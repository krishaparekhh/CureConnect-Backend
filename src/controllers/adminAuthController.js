import Admin from '../models/Admin.js';
import jwt from 'jsonwebtoken';

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'your-secret-key', {
    expiresIn: '7d',
  });
};

/**
 * Ensure permissions are properly structured and populated
 */
const ensurePermissions = (admin) => {
  if (!admin.permissions || Object.keys(admin.permissions).length === 0) {
    admin.permissions = {
      patientManagement: {
        view: true,
        enable: true,
        disable: true,
        delete: admin.role === 'Super Admin',
      },
      hospitalManagement: {
        view: true,
        add: true,
        edit: true,
        delete: admin.role === 'Super Admin',
        verifyAyushman: admin.role === 'Super Admin',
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
        delete: admin.role === 'Super Admin',
      },
      notificationManagement: {
        view: true,
        send: true,
        sendSystemWide: admin.role === 'Super Admin',
      },
      systemMonitoring: {
        view: true,
        viewLogs: admin.role === 'Super Admin',
      },
    };
  }
  return admin;
};

/**
 * Admin Login
 * POST /api/admin/auth/login
 * Body: { email, password }
 */
export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    // Find admin and include password field
    const admin = await Admin.findOne({ email }).select('+password');

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Check if admin account is active
    if (!admin.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact system administrator.',
      });
    }

    // Check if account is locked
    if (admin.isAccountLocked()) {
      return res.status(403).json({
        success: false,
        message: 'Account is locked. Try again after 15 minutes.',
        lockedUntil: admin.lockedUntil,
      });
    }

    // Verify password
    const isPasswordMatch = await admin.matchPassword(password);

    if (!isPasswordMatch) {
      // Log failed attempt
      await admin.failedLogin();
      
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        attemptsRemaining: 5 - admin.loginAttempts,
      });
    }

    // Log successful login
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('user-agent');
    await admin.logLogin(ipAddress, userAgent);

    // Generate token
    const token = generateToken(admin._id);

    // Ensure permissions are properly structured
    const adminWithPermissions = ensurePermissions(admin);

    // Remove password from response
    admin.password = undefined;

    // Build response with proper permissions
    const adminResponse = {
      id: admin._id,
      fullName: admin.fullName,
      firstName: admin.firstName,
      lastName: admin.lastName,
      email: admin.email,
      role: admin.role,
      permissions: adminWithPermissions.permissions,
      profilePhoto: admin.profilePhoto,
      department: admin.department,
    };

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      admin: adminResponse,
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: error.message,
    });
  }
};

/**
 * Get Current Admin Profile
 * GET /api/admin/auth/profile
 * Headers: Authorization: Bearer token
 */
export const getAdminProfile = async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin.id);

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found',
      });
    }

    // Ensure permissions are properly structured
    ensurePermissions(admin);

    res.status(200).json({
      success: true,
      admin: {
        id: admin._id,
        fullName: admin.fullName,
        firstName: admin.firstName,
        lastName: admin.lastName,
        email: admin.email,
        phone: admin.phone,
        role: admin.role,
        permissions: admin.permissions,
        isActive: admin.isActive,
        profilePhoto: admin.profilePhoto,
        department: admin.department,
        lastLogin: admin.lastLogin,
        createdAt: admin.createdAt,
      },
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching profile',
      error: error.message,
    });
  }
};

/**
 * Update Admin Profile
 * PUT /api/admin/auth/profile
 * Body: { firstName, lastName, phone, department, profilePhoto }
 */
export const updateAdminProfile = async (req, res) => {
  try {
    const { firstName, lastName, phone, department, profilePhoto } = req.body;

    // Find and update admin
    const admin = await Admin.findByIdAndUpdate(
      req.admin.id,
      {
        $set: {
          firstName,
          lastName,
          phone,
          department,
          profilePhoto,
          updatedAt: new Date(),
        },
      },
      { new: true, runValidators: true }
    );

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found',
      });
    }

    // Log activity
    await admin.logActivity('UPDATE_PROFILE', 'Admin', admin._id, {
      firstName,
      lastName,
      phone,
      department,
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      admin: {
        id: admin._id,
        fullName: admin.fullName,
        email: admin.email,
        phone: admin.phone,
        department: admin.department,
        profilePhoto: admin.profilePhoto,
      },
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating profile',
      error: error.message,
    });
  }
};

/**
 * Change Admin Password
 * POST /api/admin/auth/change-password
 * Body: { currentPassword, newPassword }
 */
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validation
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide current and new password',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters',
      });
    }

    // Get admin with password field
    const admin = await Admin.findById(req.admin.id).select('+password');

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found',
      });
    }

    // Verify current password
    const isPasswordMatch = await admin.matchPassword(currentPassword);

    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    // Update password
    admin.password = newPassword;
    await admin.save();

    // Log activity
    await admin.logActivity('CHANGE_PASSWORD', 'Admin', admin._id);

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error changing password',
      error: error.message,
    });
  }
};

/**
 * Admin Logout
 * POST /api/admin/auth/logout
 */
export const adminLogout = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Logout successful',
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during logout',
      error: error.message,
    });
  }
};

/**
 * Get Admin Activity Log
 * GET /api/admin/auth/activity-log
 * Query: ?page=1&limit=20
 */
export const getActivityLog = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const admin = await Admin.findById(req.admin.id);

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found',
      });
    }

    // Get paginated activity log
    const totalActivities = admin.activityLog.length;
    const activities = admin.activityLog
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice((page - 1) * limit, page * limit);

    res.status(200).json({
      success: true,
      pagination: {
        total: totalActivities,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(totalActivities / limit),
      },
      activities,
    });
  } catch (error) {
    console.error('Get activity log error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching activity log',
      error: error.message,
    });
  }
};

/**
 * Get Login History
 * GET /api/admin/auth/login-history
 * Query: ?page=1&limit=10
 */
export const getLoginHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const admin = await Admin.findById(req.admin.id);

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found',
      });
    }

    // Get paginated login history
    const totalLogins = admin.loginHistory.length;
    const logins = admin.loginHistory
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice((page - 1) * limit, page * limit);

    res.status(200).json({
      success: true,
      pagination: {
        total: totalLogins,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(totalLogins / limit),
      },
      logins,
    });
  } catch (error) {
    console.error('Get login history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching login history',
      error: error.message,
    });
  }
};
