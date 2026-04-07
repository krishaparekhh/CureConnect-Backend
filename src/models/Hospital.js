import mongoose from 'mongoose';

/**
 * Hospital Schema
 * Stores hospital information and details
 */
const hospitalSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Hospital name is required'],
      trim: true,
    },
    description: String,
    // Location
    address: {
      street: {
        type: String,
        required: true,
      },
      city: {
        type: String,
        required: true,
      },
      state: {
        type: String,
        required: true,
      },
      postalCode: {
        type: String,
        required: true,
      },
      country: {
        type: String,
        default: 'India',
      },
    },
    // Coordinates for map
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    // Contact Information
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^[0-9\-\+]{10,}$/, 'Invalid phone number'],
    },
    email: {
      type: String,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email'],
    },
    website: String,
    // Hospital Details
    registrationNumber: String,
    establishedYear: Number,
    totalBeds: Number,
    icuBeds: Number,
    // Services & Specialties
    specialties: [
      {
        type: String,
        enum: [
          'General Medicine',
          'Cardiology',
          'Neurology',
          'Orthopedics',
          'Pediatrics',
          'Gynecology',
          'ENT',
          'Dermatology',
          'Psychiatry',
          'Ophthalmology',
          'Dentistry',
          'Emergency',
          'ICU',
          'Surgery',
          'Oncology',
          'Other',
        ],
      },
    ],
    // Amenities
    amenities: [
      {
        type: String,
        enum: [
          'Parking',
          'Cafeteria',
          'Library',
          'WiFi',
          'Accommodation',
          '24/7 Emergency',
          'Ambulance Service',
          'Pharmacy',
          'Diagnostic Lab',
        ],
      },
    ],
    // Ayushman Bharat
    isAyushmanVerified: {
      type: Boolean,
      default: false,
    },
    ayushmanCertificateNumber: String,
    // Operating Hours
    operatingHours: {
      openTime: {
        type: String,
        default: '08:00',
      },
      closeTime: {
        type: String,
        default: '20:00',
      },
      is24x7: {
        type: Boolean,
        default: false,
      },
    },
    // Ratings & Reviews
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    // Status
    isVerified: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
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

// Create geospatial index for location-based queries
hospitalSchema.index({ 'coordinates': '2dsphere' });
hospitalSchema.index({ city: 1, state: 1 });
hospitalSchema.index({ isAyushmanVerified: 1 });

export default mongoose.model('Hospital', hospitalSchema);
