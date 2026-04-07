import mongoose from 'mongoose';

/**
 * Notification Schema
 * Stores real-time notifications for patients
 */
const notificationSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'Patient ID is required'],
    },
    type: {
      type: String,
      enum: [
        'HealthAlert',
        'HealthTip',
        'SystemAlert',
        'LabResult',
        'Prescription',
        'AppointmentReminder',
        'Other',
      ],
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
    },
    // Reference to related entity
    relatedEntity: {
      entityType: String, // e.g., 'Appointment', 'Hospital'
      entityId: mongoose.Schema.Types.ObjectId,
    },
    // Status
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: Date,
    // Priority
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    // Delivery
    sentVia: [
      {
        type: String,
        enum: ['Email', 'SMS', 'Push', 'InApp'],
      },
    ],
    actionUrl: String,

    createdAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(+new Date() + 30 * 24 * 60 * 60 * 1000), // 30 days
    },
  },
  { timestamps: true }
);

// TTL Index - auto delete notifications after expiry
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
notificationSchema.index({ patientId: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
