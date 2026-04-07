import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Patient from '../models/Patient.js';
import Notification from '../models/Notification.js';
import { io } from '../../server.js';

/**
 * Generate JWT Token
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

/**
 * Patient Signup Controller
 */
export const patientSignup = async (req, res) => {
  try {
    const { firstName, lastName, email, password, phone, dateOfBirth, gender, bloodGroup } = req.body;

    // Validation
    if (!firstName || !lastName || !email || !password || !phone || !dateOfBirth || !gender || !bloodGroup) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided',
      });
    }

    // Check if patient already exists
    const existingPatient = await Patient.findOne({ email });
    if (existingPatient) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered. Please login or use another email.',
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create patient
    const newPatient = new Patient({
      firstName,
      lastName,
      email,
      password: hashedPassword,
      phone,
      dateOfBirth,
      gender,
      bloodGroup,
    });

    await newPatient.save();

    // Generate token
    const token = generateToken(newPatient._id);

    // Create notification for admin (and for patient in-app) about new registration
    try {
      const created = await Notification.create({
        patientId: newPatient._id,
        type: 'Other',
        title: 'New Patient Registered',
        message: `${newPatient.firstName} ${newPatient.lastName} has registered.`,
        priority: 'Low',
        sentVia: ['InApp'],
        relatedEntity: { entityType: 'Patient', entityId: newPatient._id },
      });
      // populate patient info and emit to admins
      const notif = await Notification.findById(created._id).populate('patientId', 'firstName lastName email');
      io.to('admins').emit('admin-notification', notif);
    } catch (e) {
      console.error('Failed creating signup notification:', e.message);
    }

    // Return response
    res.status(201).json({
      success: true,
      message: 'Patient registered successfully',
      token,
      patient: {
        id: newPatient._id,
        firstName: newPatient.firstName,
        lastName: newPatient.lastName,
        email: newPatient.email,
        phone: newPatient.phone,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({
      success: false,
      message: 'Error during signup',
      error: error.message,
    });
  }
};

/**
 * Patient Login Controller
 */
export const patientLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    // Find patient
    const patient = await Patient.findOne({ email }).select('+password');
    if (!patient) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Check if account is active
    if (!patient.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account has been deactivated',
      });
    }

    // Verify password
    const isPasswordMatch = await bcrypt.compare(password, patient.password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Generate token
    const token = generateToken(patient._id);

    // Return response
    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      patient: {
        id: patient._id,
        firstName: patient.firstName,
        lastName: patient.lastName,
        email: patient.email,
        phone: patient.phone,
        bloodGroup: patient.bloodGroup,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Error during login',
      error: error.message,
    });
  }
};

/**
 * Patient Logout Controller
 */
export const patientLogout = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Logout successful. Token invalidated on client side.',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error during logout',
      error: error.message,
    });
  }
};

/**
 * Get Current Patient Profile
 */
export const getCurrentPatient = async (req, res) => {
  try {
    const patient = await Patient.findById(req.userId);

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    res.status(200).json({
      success: true,
      patient,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching patient profile',
      error: error.message,
    });
  }
};

/**
 * Update Patient Profile
 */
export const updatePatientProfile = async (req, res) => {
  try {
    const { firstName, lastName, phone, address, gender, emergencyContact, medicalHistory, allergies, languagePreference, darkModeEnabled } =
      req.body;

    // Find and update patient
    const updateData = {
      firstName: firstName || undefined,
      lastName: lastName || undefined,
      phone: phone || undefined,
      medicalHistory: medicalHistory || undefined,
      allergies: allergies || undefined,
      languagePreference: languagePreference || undefined,
      darkModeEnabled: darkModeEnabled || undefined,
      updatedAt: new Date(),
    };

    // Handle address - if it's a string, store it in the street field
    if (address !== undefined) {
      if (typeof address === 'string') {
        updateData.address = { street: address };
      } else {
        updateData.address = address;
      }
    }

    // Handle gender
    if (gender !== undefined) {
      updateData.gender = gender;
    }

    // Handle emergency contact
    if (emergencyContact !== undefined) {
      updateData.emergencyContact = emergencyContact;
    }

    const patient = await Patient.findByIdAndUpdate(
      req.userId,
      updateData,
      { new: true, runValidators: true }
    );

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      patient,
    });
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating profile',
      error: error.message,
    });
  }
};
