import mongoose from 'mongoose';

/**
 * Health Tracker Schema
 * Stores daily health metrics for patients
 */
const healthTrackerSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'Patient ID is required'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    // Weight Tracking
    weight: {
      value: Number, // in kg
      unit: {
        type: String,
        enum: ['kg', 'lbs'],
        default: 'kg',
      },
    },
    // Blood Pressure
    bloodPressure: {
      systolic: Number, // e.g., 120
      diastolic: Number, // e.g., 80
      date: Date,
    },
    // Blood Sugar
    bloodSugar: {
      fasting: Number, // in mg/dL
      postMeal: Number, // in mg/dL
      random: Number,
      type: {
        type: String,
        enum: ['Fasting', 'PostMeal', 'Random'],
      },
      date: Date,
    },
    // Heart Rate
    heartRate: {
      value: Number, // beats per minute
      date: Date,
    },
    // Temperature
    bodyTemperature: {
      value: Number, // in Celsius
      date: Date,
    },
    // Additional Metrics
    mood: {
      type: String,
      enum: ['Excellent', 'Good', 'Fair', 'Poor'],
    },
    sleepHours: Number,
    exerciseMinutes: Number,
    waterIntakeGlasses: Number,
    // Pain & energy tracking
    painLevel: {
      type: Number,
      min: 0,
      max: 10,
    },
    painArea: String,
    energyLevel: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
    },
    // Medication adherence percent
    medicationAdherence: Number,
    // Symptoms list
    symptoms: [
      {
        name: String,
        severity: Number,
      },
    ],
    // Medications Taken
    medicationsTaken: [
      {
        medicationName: String,
        dosage: String,
        time: String,
      },
    ],
    // Notes
    notes: {
      type: String,
      maxlength: 500,
    },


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

// Index for quick retrieval
healthTrackerSchema.index({ patientId: 1, date: -1 });

export default mongoose.model('HealthTracker', healthTrackerSchema);
