import mongoose from 'mongoose';

/**
 * Patient Schema
 * Stores all patient user information
 */
const patientSchema = new mongoose.Schema(
  {
    // Personal Information
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false, // Don't return password by default
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^[0-9]{10}$/, 'Phone number must be 10 digits'],
    },
    dateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required'],
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other'],
      required: [true, 'Gender is required'],
    },
    address: {
      street: String,
      city: String,
      state: String,
      postalCode: String,
      country: {
        type: String,
        default: 'India',
      },
    },
    // Medical Information
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Not Known'],
      required: [true, 'Blood group is required'],
    },
    allergies: [String], // e.g., ['Penicillin', 'Nuts']
    medicalHistory: [String], // e.g., ['Diabetes', 'Hypertension']
    emergencyContact: {
      name: String,
      phone: String,
      relationship: String,
    },
    // Account Status
    isActive: {
      type: Boolean,
      default: true,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    // Preferences
    languagePreference: {
      type: String,
      default: 'en',
      enum: ['en', 'hi', 'es'],
    },
    darkModeEnabled: {
      type: Boolean,
      default: false,
    },
    notificationPreferences: {
      emailNotifications: {
        type: Boolean,
        default: true,
      },
      pushNotifications: {
        type: Boolean,
        default: true,
      },
      appointmentReminders: {
        type: Boolean,
        default: true,
      },
      healthTips: {
        type: Boolean,
        default: true,
      },
    },
    // Ayushman Bharat
    ayushmanId: String, // Ayushman Bharat ID if exists

    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Patient', patientSchema);
