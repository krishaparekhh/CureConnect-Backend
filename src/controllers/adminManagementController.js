import Patient from '../models/Patient.js';
import Hospital from '../models/Hospital.js';
import Feedback from '../models/Feedback.js';
import Notification from '../models/Notification.js';
import Admin from '../models/Admin.js';

/**
 * ==================== PATIENT MANAGEMENT ====================
 */

/**
 * Get All Patients
 * GET /api/admin/patients
 * Query: ?page=1&limit=10&search=name&status=active
 */
export const getAllPatients = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = 'active' } = req.query;

    let query = {};

    // Search by name or email
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    // Filter by status
    if (status === 'active') {
      query.isActive = true;
    } else if (status === 'inactive') {
      query.isActive = false;
    }

    const skip = (page - 1) * limit;
    const total = await Patient.countDocuments(query);
    const patients = await Patient.find(query)
      .select('_id firstName lastName email phone bloodGroup isActive createdAt')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
      patients,
    });
  } catch (error) {
    console.error('Get patients error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching patients',
      error: error.message,
    });
  }
};

/**
 * Get Patient Details
 * GET /api/admin/patients/:patientId
 */
export const getPatientDetails = async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.patientId);

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    // Get patient's feedback count
    const feedbackCount = await Feedback.countDocuments({
      patientId: patient._id,
    });

    res.status(200).json({
      success: true,
      patient: {
        id: patient._id,
        fullName: `${patient.firstName} ${patient.lastName}`,
        firstName: patient.firstName,
        lastName: patient.lastName,
        email: patient.email,
        phone: patient.phone,
        dateOfBirth: patient.dateOfBirth,
        gender: patient.gender,
        bloodGroup: patient.bloodGroup,
        allergies: patient.allergies,
        medicalHistory: patient.medicalHistory,
        emergencyContact: patient.emergencyContact,
        isActive: patient.isActive,
        createdAt: patient.createdAt,
        feedbackCount,
      },
    });
  } catch (error) {
    console.error('Get patient details error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching patient details',
      error: error.message,
    });
  }
};

/**
 * Enable Patient Account
 * PUT /api/admin/patients/:patientId/enable
 */
export const enablePatient = async (req, res) => {
  try {
    const patient = await Patient.findByIdAndUpdate(
      req.params.patientId,
      { isActive: true },
      { new: true }
    );

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    // Log activity
    const admin = await Admin.findById(req.admin.id);
    await admin.logActivity('ENABLE_PATIENT', 'Patient', patient._id, {
      action: 'Account enabled',
    });

    res.status(200).json({
      success: true,
      message: 'Patient account enabled successfully',
    });
  } catch (error) {
    console.error('Enable patient error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error enabling patient',
      error: error.message,
    });
  }
};

/**
 * Disable Patient Account
 * PUT /api/admin/patients/:patientId/disable
 */
export const disablePatient = async (req, res) => {
  try {
    const { reason = '' } = req.body;

    const patient = await Patient.findByIdAndUpdate(
      req.params.patientId,
      { isActive: false },
      { new: true }
    );

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    // Log activity
    const admin = await Admin.findById(req.admin.id);
    await admin.logActivity('DISABLE_PATIENT', 'Patient', patient._id, {
      action: 'Account disabled',
      reason,
    });

    // Create notification for patient
    await Notification.create({
      patientId: patient._id,
      type: 'AccountDisabled',
      title: 'Account Disabled',
      message: `Your account has been disabled. Reason: ${reason || 'Not specified'}. Contact support for more information.`,
      priority: 'High',
      sentVia: ['InApp'],
    });

    res.status(200).json({
      success: true,
      message: 'Patient account disabled successfully',
    });
  } catch (error) {
    console.error('Disable patient error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error disabling patient',
      error: error.message,
    });
  }
};

/**
 * ==================== HOSPITAL MANAGEMENT ====================
 */

/**
 * Get All Hospitals
 * GET /api/admin/hospitals
 * Query: ?page=1&limit=10&search=name&verified=all
 */
export const getAllHospitals = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', verified = 'all' } = req.query;

    let query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
        { state: { $regex: search, $options: 'i' } },
      ];
    }

    if (verified === 'true') {
      query.isAyushmanVerified = true;
    } else if (verified === 'false') {
      query.isAyushmanVerified = false;
    }

    const skip = (page - 1) * limit;
    const total = await Hospital.countDocuments(query);
    const hospitals = await Hospital.find(query)
      .select(
        '_id name city state phone email isAyushmanVerified averageRating totalReviews createdAt'
      )
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
      hospitals,
    });
  } catch (error) {
    console.error('Get hospitals error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching hospitals',
      error: error.message,
    });
  }
};

/**
 * Add Hospital
 * POST /api/admin/hospitals
 */
export const addHospital = async (req, res) => {
  try {
    const {
      name,
      phone,
      email,
      website,
      registrationNumber,
      establishedYear,
      street,
      city,
      state,
      postalCode,
      country,
      specialties,
      amenities,
      totalBeds,
      icuBeds,
    } = req.body;

    // Validation
    if (!name || !phone || !email || !street || !city || !state) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields',
      });
    }

    // Create hospital
    const hospital = await Hospital.create({
      name,
      phone,
      email,
      website,
      registrationNumber,
      establishedYear,
      address: {
        street,
        city,
        state,
        postalCode,
        country: country || 'India',
      },
      specialties: specialties || [],
      amenities: amenities || [],
      totalBeds: totalBeds || 0,
      icuBeds: icuBeds || 0,
    });

    // Log activity
    const admin = await Admin.findById(req.admin.id);
    await admin.logActivity('ADD_HOSPITAL', 'Hospital', hospital._id, {
      name,
      city,
      state,
    });

    res.status(201).json({
      success: true,
      message: 'Hospital added successfully',
      hospital,
    });
  } catch (error) {
    console.error('Add hospital error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error adding hospital',
      error: error.message,
    });
  }
};

/**
 * Update Hospital Details
 * PUT /api/admin/hospitals/:hospitalId
 */
export const updateHospital = async (req, res) => {
  try {
    const {
      name,
      phone,
      email,
      website,
      registrationNumber,
      establishedYear,
      street,
      city,
      state,
      postalCode,
      country,
      specialties,
      amenities,
      totalBeds,
      icuBeds,
    } = req.body;

    const hospital = await Hospital.findByIdAndUpdate(
      req.params.hospitalId,
      {
        $set: {
          name,
          phone,
          email,
          website,
          registrationNumber,
          establishedYear,
          'address.street': street,
          'address.city': city,
          'address.state': state,
          'address.postalCode': postalCode,
          'address.country': country || 'India',
          specialties,
          amenities,
          totalBeds,
          icuBeds,
        },
      },
      { new: true, runValidators: true }
    );

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found',
      });
    }

    // Log activity
    const admin = await Admin.findById(req.admin.id);
    await admin.logActivity('UPDATE_HOSPITAL', 'Hospital', hospital._id, {
      name,
      city,
      state,
    });

    res.status(200).json({
      success: true,
      message: 'Hospital updated successfully',
      hospital,
    });
  } catch (error) {
    console.error('Update hospital error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating hospital',
      error: error.message,
    });
  }
};

/**
 * Verify Hospital as Ayushman
 * PUT /api/admin/hospitals/:hospitalId/verify-ayushman
 */
export const verifyAyushman = async (req, res) => {
  try {
    const { ayushmanCertificateNumber } = req.body;

    if (!ayushmanCertificateNumber) {
      return res.status(400).json({
        success: false,
        message: 'Please provide Ayushman certificate number',
      });
    }

    const hospital = await Hospital.findByIdAndUpdate(
      req.params.hospitalId,
      {
        $set: {
          isAyushmanVerified: true,
          ayushmanCertificateNumber,
        },
      },
      { new: true }
    );

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found',
      });
    }

    // Log activity
    const admin = await Admin.findById(req.admin.id);
    await admin.logActivity('VERIFY_AYUSHMAN', 'Hospital', hospital._id, {
      certificateNumber: ayushmanCertificateNumber,
    });

    res.status(200).json({
      success: true,
      message: 'Hospital verified as Ayushman successfully',
      hospital,
    });
  } catch (error) {
    console.error('Verify Ayushman error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error verifying hospital',
      error: error.message,
    });
  }
};

/**
 * Delete Hospital
 * DELETE /api/admin/hospitals/:hospitalId
 */
export const deleteHospital = async (req, res) => {
  try {
    const hospital = await Hospital.findByIdAndDelete(req.params.hospitalId);

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found',
      });
    }

    // Log activity
    const admin = await Admin.findById(req.admin.id);
    await admin.logActivity('DELETE_HOSPITAL', 'Hospital', hospital._id, {
      name: hospital.name,
    });

    res.status(200).json({
      success: true,
      message: 'Hospital deleted successfully',
    });
  } catch (error) {
    console.error('Delete hospital error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting hospital',
      error: error.message,
    });
  }
};

/**
 * ==================== FEEDBACK MANAGEMENT ====================
 */

/**
 * Get All Feedback
 * GET /api/admin/feedback
 * Query: ?page=1&limit=10&flagged=false
 */
export const getAllFeedback = async (req, res) => {
  try {
    const { page = 1, limit = 10, flagged = 'false' } = req.query;

    let query = {};

    if (flagged === 'true') {
      query.isFlagged = true;
    } else {
      query.isFlagged = false;
    }

    const skip = (page - 1) * limit;
    const total = await Feedback.countDocuments(query);
    const feedback = await Feedback.find(query)
      .populate('patientId', 'firstName lastName email')
      .populate('hospitalId', 'name')
      .select('_id title overallRating isFlagged createdAt patientId hospitalId')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
      feedback,
    });
  } catch (error) {
    console.error('Get feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching feedback',
      error: error.message,
    });
  }
};

/**
 * Flag Feedback
 * PUT /api/admin/feedback/:feedbackId/flag
 */
export const flagFeedback = async (req, res) => {
  try {
    const { flagReason } = req.body;

    const feedback = await Feedback.findByIdAndUpdate(
      req.params.feedbackId,
      {
        $set: {
          isFlagged: true,
          flagReason: flagReason || 'Flagged by admin',
        },
      },
      { new: true }
    );

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found',
      });
    }

    // Log activity
    const admin = await Admin.findById(req.admin.id);
    await admin.logActivity('FLAG_FEEDBACK', 'Feedback', feedback._id, {
      reason: flagReason,
    });

    res.status(200).json({
      success: true,
      message: 'Feedback flagged successfully',
      feedback,
    });
  } catch (error) {
    console.error('Flag feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error flagging feedback',
      error: error.message,
    });
  }
};

/**
 * Unflag Feedback
 * PUT /api/admin/feedback/:feedbackId/unflag
 */
export const unflagFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.findByIdAndUpdate(
      req.params.feedbackId,
      {
        $set: {
          isFlagged: false,
          flagReason: null,
        },
      },
      { new: true }
    );

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found',
      });
    }

    // Log activity
    const admin = await Admin.findById(req.admin.id);
    await admin.logActivity('UNFLAG_FEEDBACK', 'Feedback', feedback._id);

    res.status(200).json({
      success: true,
      message: 'Feedback unflagged successfully',
      feedback,
    });
  } catch (error) {
    console.error('Unflag feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error unflagging feedback',
      error: error.message,
    });
  }
};

/**
 * Delete Feedback
 * DELETE /api/admin/feedback/:feedbackId
 */
export const deleteFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.findByIdAndDelete(req.params.feedbackId);

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found',
      });
    }

    // Log activity
    const admin = await Admin.findById(req.admin.id);
    await admin.logActivity('DELETE_FEEDBACK', 'Feedback', feedback._id);

    res.status(200).json({
      success: true,
      message: 'Feedback deleted successfully',
    });
  } catch (error) {
    console.error('Delete feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting feedback',
      error: error.message,
    });
  }
};
