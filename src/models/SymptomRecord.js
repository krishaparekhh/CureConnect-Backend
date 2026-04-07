import mongoose from 'mongoose';

/**
 * Symptom Record Schema
 * Stores patient symptom submissions and AI analysis results
 */
const symptomRecordSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'Patient ID is required'],
    },
    symptoms: {
      type: [String],
      required: [true, 'At least one symptom is required'],
      validate: {
        validator: (v) => v.length > 0,
        message: 'At least one symptom must be provided',
      },
    },
    symptomDescription: {
      type: String,
      maxlength: 1000,
    },
    durationInDays: {
      type: Number,
      min: 1,
    },
    severity: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      required: true,
    },
    // AI Analysis Results
    aiAnalysis: {
      possibleConditions: [
        {
          name: String,
          probability: Number, // 0-100
          description: String,
        },
      ],
      recommendedAction: {
        type: String,
        enum: ['Home Care', 'Consult Doctor Online', 'Visit Hospital', 'Emergency'],
      },
      advice: String,
      disclaimer: {
        type: String,
        default: 'This is not a medical diagnosis. Please consult a healthcare professional for accurate diagnosis.',
      },
    },
    // Follow-up
    consultedDoctor: {
      type: Boolean,
      default: false,
    },
    doctorDiagnosis: String,
    resolvedDate: Date,

    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Index for quick retrieval
symptomRecordSchema.index({ patientId: 1, createdAt: -1 });

export default mongoose.model('SymptomRecord', symptomRecordSchema);
