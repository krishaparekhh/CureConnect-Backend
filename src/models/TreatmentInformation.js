import mongoose from 'mongoose';

/**
 * Treatment Information Schema
 * Stores disease-wise treatment information
 */
const treatmentInformationSchema = new mongoose.Schema(
  {
    diseaseName: {
      type: String,
      required: [true, 'Disease name is required'],
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 2000,
    },
    causes: [String],
    symptoms: [String],
    riskFactors: [String],
    // Treatment Information
    treatment: {
      overview: String,
      medications: [
        {
          name: String,
          dosage: String,
          frequency: String,
          sideEffects: String,
          precautions: String,
        },
      ],
      therapies: [String], // e.g., Physical Therapy, Counseling
      durationType: String, // e.g., 'Short-term', 'Long-term'
    },
    // Home Care
    homeCare: {
      tips: [String],
      dietRecommendations: String,
      lifestyleChanges: [String],
    },
    // Do's and Don'ts
    dos: [String],
    donts: [String],
    // When to Consult
    consultDoctor: {
      symptoms: [String],
      urgency: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Emergency'],
      },
      advice: String,
    },
    // Prevention
    prevention: [String],
    // Complications
    complications: [String],
    // Additional Resources
    resources: [
      {
        title: String,
        url: String,
      },
    ],
    // Medical Information
    medicalCode: String, // ICD code if available
    severity: {
      type: String,
      enum: ['Mild', 'Moderate', 'Severe'],
    },
    isApproved: {
      type: Boolean,
      default: false,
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

treatmentInformationSchema.index({ diseaseName: 1 });

export default mongoose.model('TreatmentInformation', treatmentInformationSchema);
