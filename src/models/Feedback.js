import mongoose from 'mongoose';

/**
 * Feedback & Rating Schema
 * Stores patient feedback and ratings for hospitals/doctors
 */
const feedbackSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'Patient ID is required'],
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
    },
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: [true, 'Hospital ID is required'],
    },
    doctorName: String,
    feedbackType: {
      type: String,
      enum: ['Hospital', 'Doctor', 'Both'],
      default: 'Hospital',
    },
    // Rating (1-5 stars)
    overallRating: {
      type: Number,
      required: [true, 'Overall rating is required'],
      min: 1,
      max: 5,
    },
    // Detailed Ratings
    ratings: {
      staffBehavior: {
        type: Number,
        min: 1,
        max: 5,
      },
      cleanliness: {
        type: Number,
        min: 1,
        max: 5,
      },
      facilities: {
        type: Number,
        min: 1,
        max: 5,
      },
      waitingTime: {
        type: Number,
        min: 1,
        max: 5,
      },
      valueForMoney: {
        type: Number,
        min: 1,
        max: 5,
      },
      treatmentEffectiveness: {
        type: Number,
        min: 1,
        max: 5,
      },
    },
    // Feedback Text
    title: {
      type: String,
      required: [true, 'Feedback title is required'],
      maxlength: 100,
    },
    description: {
      type: String,
      required: [true, 'Feedback description is required'],
      maxlength: 1000,
    },
    // Recommendation
    wouldRecommend: {
      type: Boolean,
      required: true,
    },
    // Highlights
    positivePoints: [String],
    improvementAreas: [String],
    // Visibility
    isAnonymous: {
      type: Boolean,
      default: false,
    },
    isPublish: {
      type: Boolean,
      default: true,
    },
    // Moderation
    isApproved: {
      type: Boolean,
      default: false,
    },
    isFlagged: {
      type: Boolean,
      default: false,
    },
    flagReason: String,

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
feedbackSchema.index({ hospitalId: 1, createdAt: -1 });
feedbackSchema.index({ patientId: 1, createdAt: -1 });

export default mongoose.model('Feedback', feedbackSchema);
