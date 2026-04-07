import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
    },
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
    },
    doctorName: {
      type: String,
      trim: true,
      default: 'General Physician',
    },
    specialty: {
      type: String,
      trim: true,
      required: true,
    },
    appointmentDate: {
      type: Date,
      required: true,
    },
    timeSlot: {
      type: String,
      trim: true,
      required: true,
    },
    appointmentType: {
      type: String,
      trim: true,
      default: 'Consultation',
    },
    reason: {
      type: String,
      trim: true,
    },
    isVirtual: {
      type: Boolean,
      default: false,
    },
    confirmationCode: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['Scheduled', 'Confirmed', 'Completed', 'Cancelled', 'Rescheduled'],
      default: 'Scheduled',
    },
    cancellationReason: {
      type: String,
      trim: true,
    },
    cancelledAt: {
      type: Date,
    },
    cancelledBy: {
      type: String,
      trim: true,
    },
    followUpRequested: {
      type: Boolean,
      default: false,
    },
    patientNotes: [
      {
        text: { type: String, trim: true },
        date: { type: Date, default: Date.now },
      },
    ],
    notes: {
      type: String,
      trim: true,
    },
    treatment: {
      medications: [
        {
          name: { type: String, trim: true },
          dosage: { type: String, trim: true },
          taken: { type: Boolean, default: false },
        },
      ],
      status: {
        type: String,
        trim: true,
      },
      plan: {
        type: String,
        trim: true,
      },
      diagnosis: {
        type: String,
        trim: true,
      },
      doctorNotes: {
        type: String,
        trim: true,
      },
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Appointment', appointmentSchema);
