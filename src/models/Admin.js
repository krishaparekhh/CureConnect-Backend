import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// Define permission schemas
const PermissionSchema = new mongoose.Schema(
  {
    patientManagement: {
      view: { type: Boolean, default: true },
      enable: { type: Boolean, default: true },
      disable: { type: Boolean, default: true },
      delete: { type: Boolean, default: false },
      _id: false,
    },
    hospitalManagement: {
      view: { type: Boolean, default: true },
      add: { type: Boolean, default: true },
      edit: { type: Boolean, default: true },
      delete: { type: Boolean, default: false },
      verifyAyushman: { type: Boolean, default: false },
      _id: false,
    },
    appointmentManagement: {
      view: { type: Boolean, default: true },
      approve: { type: Boolean, default: true },
      reschedule: { type: Boolean, default: true },
      cancel: { type: Boolean, default: true },
      _id: false,
    },
    feedbackManagement: {
      view: { type: Boolean, default: true },
      flag: { type: Boolean, default: true },
      delete: { type: Boolean, default: false },
      _id: false,
    },
    notificationManagement: {
      view: { type: Boolean, default: true },
      send: { type: Boolean, default: true },
      sendSystemWide: { type: Boolean, default: false },
      _id: false,
    },
    systemMonitoring: {
      view: { type: Boolean, default: true },
      viewLogs: { type: Boolean, default: false },
      _id: false,
    },
  },
  { _id: false }
);

const AdminSchema = new mongoose.Schema(
  {
    // Basic Information
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
      minlength: [2, 'First name must be at least 2 characters'],
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
      minlength: [2, 'Last name must be at least 2 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email'],
    },
    phone: {
      type: String,
      validate: {
        validator: function (v) {
          return !v || /^\d{10}$/.test(v);
        },
        message: 'Phone number must be 10 digits',
      },
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Don't return password by default
    },
    // Role & Permissions
    role: {
      type: String,
      enum: ['Super Admin', 'Admin', 'Moderator'],
      default: 'Admin',
      required: true,
    },
    permissions: {
      type: PermissionSchema,
      default: () => ({}),
    },
    // Account Status
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    loginAttempts: {
      type: Number,
      default: 0,
    },
    isLocked: {
      type: Boolean,
      default: false,
    },
    lockedUntil: {
      type: Date,
      default: null,
    },
    // Activity Tracking
    loginHistory: [
      {
        timestamp: Date,
        ipAddress: String,
        userAgent: String,
      },
    ],
    activityLog: [
      {
        action: String,
        entity: String,
        entityId: mongoose.Schema.Types.ObjectId,
        changes: mongoose.Schema.Types.Mixed,
        timestamp: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    // Profile Settings
    department: {
      type: String,
      enum: ['Operations', 'Technical', 'Management', 'Quality Assurance'],
      default: 'Operations',
    },
    profilePhoto: {
      type: String,
      default: null,
    },
    // Timestamps
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for full name
AdminSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// Initialize permissions before saving
AdminSchema.pre('save', async function (next) {
  // Initialize permissions with all default values if not set
  if (!this.permissions || Object.keys(this.permissions).length === 0) {
    this.permissions = {
      patientManagement: {
        view: true,
        enable: true,
        disable: true,
        delete: false,
      },
      hospitalManagement: {
        view: true,
        add: true,
        edit: true,
        delete: false,
        verifyAyushman: false,
      },
      appointmentManagement: {
        view: true,
        approve: true,
        reschedule: true,
        cancel: true,
      },
      feedbackManagement: {
        view: true,
        flag: true,
        delete: false,
      },
      notificationManagement: {
        view: true,
        send: true,
        sendSystemWide: false,
      },
      systemMonitoring: {
        view: true,
        viewLogs: false,
      },
    };

    // Grant all permissions to Super Admin
    if (this.role === 'Super Admin') {
      Object.keys(this.permissions).forEach((resource) => {
        Object.keys(this.permissions[resource]).forEach((action) => {
          this.permissions[resource][action] = true;
        });
      });
    }
  }

  next();
});

// Hash password before saving
AdminSchema.pre('save', async function (next) {
  // Only hash if password is modified
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
AdminSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Method to log activity
AdminSchema.methods.logActivity = function (action, entity, entityId, changes = {}) {
  this.activityLog.push({
    action,
    entity,
    entityId,
    changes,
    timestamp: new Date(),
  });
  return this.save();
};

// Method to log login
AdminSchema.methods.logLogin = function (ipAddress, userAgent) {
  this.loginHistory.push({
    timestamp: new Date(),
    ipAddress,
    userAgent,
  });
  this.lastLogin = new Date();
  this.loginAttempts = 0; // Reset login attempts on successful login
  this.isLocked = false;
  return this.save();
};

// Method to handle failed login attempts
AdminSchema.methods.failedLogin = function () {
  this.loginAttempts += 1;
  
  // Lock account after 5 failed attempts for 15 minutes
  if (this.loginAttempts >= 5) {
    this.isLocked = true;
    this.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
  }
  
  return this.save();
};

// Method to unlock account
AdminSchema.methods.unlockAccount = function () {
  this.isLocked = false;
  this.lockedUntil = null;
  this.loginAttempts = 0;
  return this.save();
};

// Method to check if account is locked
AdminSchema.methods.isAccountLocked = function () {
  if (this.isLocked && this.lockedUntil < new Date()) {
    return false; // Lock has expired
  }
  return this.isLocked;
};

// Compound indexes for performance
AdminSchema.index({ email: 1 });
AdminSchema.index({ role: 1 });
AdminSchema.index({ isActive: 1 });
AdminSchema.index({ createdAt: -1 });
AdminSchema.index({ 'loginHistory.timestamp': -1 });

export default mongoose.model('Admin', AdminSchema);
