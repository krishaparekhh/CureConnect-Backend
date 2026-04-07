import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';

/**
 * Ensure permissions are properly structured
 */
const ensurePermissions = (admin) => {
  if (!admin.permissions || Object.keys(admin.permissions).length === 0) {
    return {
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
  return admin.permissions;
};

/**
 * Admin Authentication Middleware
 * Verifies JWT token and attaches admin info to request
 */
export const adminAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Please provide a valid token',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const admin = await Admin.findById(decoded.id);

    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Admin not found or account inactive',
      });
    }

    req.admin = {
      id: admin._id,
      email: admin.email,
      role: admin.role,
      permissions: ensurePermissions(admin),
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
      error: error.message,
    });
  }
};

/**
 * Role-Based Access Control Middleware
 * Checks if admin has required role
 */
export const adminRoleCheck = (requiredRoles) => {
  return (req, res, next) => {
    if (!requiredRoles.includes(req.admin.role)) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: Insufficient permissions',
      });
    }
    next();
  };
};

/**
 * Permission Check Middleware
 * Checks if admin has specific permission
 */
export const checkPermission = (resource, action) => {
  return (req, res, next) => {
    const permission = req.admin.permissions[resource];

    if (!permission || !permission[action]) {
      return res.status(403).json({
        success: false,
        message: `Unauthorized: You don't have permission to ${action} ${resource}`,
      });
    }

    next();
  };
};

/**
 * Super Admin Only Middleware
 */
export const superAdminOnly = (req, res, next) => {
  if (req.admin.role !== 'Super Admin') {
    return res.status(403).json({
      success: false,
      message: 'Unauthorized: This action requires Super Admin role',
    });
  }
  next();
};

/**
 * Error Handling Middleware
 */
export const errorHandler = (err, req, res, next) => {
  console.error('Admin error:', err);

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: Object.values(err.errors).map((e) => e.message),
    });
  }

  if (err.code === 11000) {
    return res.status(400).json({
      success: false,
      message: 'Duplicate field value',
    });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Server error',
    error: process.env.NODE_ENV === 'development' ? err : {},
  });
};
