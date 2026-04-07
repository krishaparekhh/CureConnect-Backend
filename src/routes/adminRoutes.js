import express from 'express';
import {
  adminLogin,
  getAdminProfile,
  updateAdminProfile,
  changePassword,
  adminLogout,
  getActivityLog,
  getLoginHistory,
} from '../controllers/adminAuthController.js';
import {
  getAllPatients,
  getPatientDetails,
  enablePatient,
  disablePatient,
  getAllHospitals,
  addHospital,
  updateHospital,
  verifyAyushman,
  deleteHospital,
  getAllFeedback,
  flagFeedback,
  unflagFeedback,
  deleteFeedback,
} from '../controllers/adminManagementController.js';
import {
  getAdminAppointments,
  approveAppointment,
  cancelAppointment,
  markAppointmentCompleted,
} from '../controllers/appointmentController.js';
import {
  getDashboardSummary,
  getSystemActivity,
  getAllAdmins,
  createAdmin,
  updateAdmin,
  deactivateAdmin,
  getStatistics,
} from '../controllers/adminDashboardController.js';
import {
  getAllNotifications,
  sendNotificationToPatient,
  sendSystemWideNotification,
  sendBulkNotifications,
  getNotificationDetails,
  deleteNotification,
  getNotificationStats,
} from '../controllers/adminNotificationController.js';
import {
  adminAuth,
  adminRoleCheck,
  checkPermission,
  superAdminOnly,
} from '../middleware/adminAuth.js';

const router = express.Router();

/**
 * ==================== AUTHENTICATION ROUTES ====================
 */

// Login (No auth required)
router.post('/auth/login', adminLogin);

// Logout (Protected)
router.post('/auth/logout', adminAuth, adminLogout);

// Get Profile (Protected)
router.get('/auth/profile', adminAuth, getAdminProfile);

// Update Profile (Protected)
router.put('/auth/profile', adminAuth, updateAdminProfile);

// Change Password (Protected)
router.post('/auth/change-password', adminAuth, changePassword);

// Activity Log (Protected)
router.get('/auth/activity-log', adminAuth, getActivityLog);

// Login History (Protected)
router.get('/auth/login-history', adminAuth, getLoginHistory);

/**
 * ==================== DASHBOARD ROUTES ====================
 */

// Get Dashboard Summary (Protected)
router.get(
  '/dashboard/summary',
  adminAuth,
  checkPermission('systemMonitoring', 'view'),
  getDashboardSummary
);

// Get System Activity (Protected)
router.get(
  '/dashboard/activity',
  adminAuth,
  checkPermission('systemMonitoring', 'view'),
  getSystemActivity
);

// Get Statistics (Protected)
router.get(
  '/dashboard/statistics',
  adminAuth,
  checkPermission('systemMonitoring', 'view'),
  getStatistics
);

/**
 * ==================== ADMIN USER MANAGEMENT ====================
 */

// Get All Admins (Super Admin Only)
router.get(
  '/dashboard/admins',
  adminAuth,
  superAdminOnly,
  getAllAdmins
);

// Create New Admin (Super Admin Only)
router.post(
  '/dashboard/admins',
  adminAuth,
  superAdminOnly,
  createAdmin
);

// Update Admin (Super Admin Only)
router.put(
  '/dashboard/admins/:adminId',
  adminAuth,
  superAdminOnly,
  updateAdmin
);

// Deactivate Admin (Super Admin Only)
router.put(
  '/dashboard/admins/:adminId/deactivate',
  adminAuth,
  superAdminOnly,
  deactivateAdmin
);

/**
 * ==================== PATIENT MANAGEMENT ROUTES ====================
 */

// Get All Patients (Protected)
router.get(
  '/patients',
  adminAuth,
  checkPermission('patientManagement', 'view'),
  getAllPatients
);

// Get Patient Details (Protected)
router.get(
  '/patients/:patientId',
  adminAuth,
  checkPermission('patientManagement', 'view'),
  getPatientDetails
);

// List Appointments (Protected)
router.get(
  '/appointments',
  adminAuth,
  checkPermission('appointmentManagement', 'view'),
  getAdminAppointments
);

// Approve Appointment (Protected)
router.put(
  '/appointments/:appointmentId/approve',
  adminAuth,
  checkPermission('appointmentManagement', 'approve'),
  approveAppointment
);

// Mark Appointment Completed (Protected)
router.put(
  '/appointments/:appointmentId/complete',
  adminAuth,
  checkPermission('appointmentManagement', 'approve'),
  markAppointmentCompleted
);

// Cancel Appointment (Protected)
router.put(
  '/appointments/:appointmentId/cancel',
  adminAuth,
  checkPermission('appointmentManagement', 'cancel'),
  cancelAppointment
);

// Enable Patient (Protected)
router.put(
  '/patients/:patientId/enable',
  adminAuth,
  checkPermission('patientManagement', 'enable'),
  enablePatient
);

// Disable Patient (Protected)
router.put(
  '/patients/:patientId/disable',
  adminAuth,
  checkPermission('patientManagement', 'disable'),
  disablePatient
);

/**
 * ==================== HOSPITAL MANAGEMENT ROUTES ====================
 */

// Get All Hospitals (Protected)
router.get(
  '/hospitals',
  adminAuth,
  checkPermission('hospitalManagement', 'view'),
  getAllHospitals
);

// Add Hospital (Protected)
router.post(
  '/hospitals',
  adminAuth,
  checkPermission('hospitalManagement', 'add'),
  addHospital
);

// Update Hospital (Protected)
router.put(
  '/hospitals/:hospitalId',
  adminAuth,
  checkPermission('hospitalManagement', 'edit'),
  updateHospital
);

// Verify Hospital as Ayushman (Protected)
router.put(
  '/hospitals/:hospitalId/verify-ayushman',
  adminAuth,
  checkPermission('hospitalManagement', 'verifyAyushman'),
  verifyAyushman
);

// Delete Hospital (Protected)
router.delete(
  '/hospitals/:hospitalId',
  adminAuth,
  checkPermission('hospitalManagement', 'delete'),
  deleteHospital
);

/**
 * ==================== FEEDBACK MANAGEMENT ROUTES ====================
 */

// Get All Feedback (Protected)
router.get(
  '/feedback',
  adminAuth,
  checkPermission('feedbackManagement', 'view'),
  getAllFeedback
);

// Flag Feedback (Protected)
router.put(
  '/feedback/:feedbackId/flag',
  adminAuth,
  checkPermission('feedbackManagement', 'flag'),
  flagFeedback
);

// Unflag Feedback (Protected)
router.put(
  '/feedback/:feedbackId/unflag',
  adminAuth,
  checkPermission('feedbackManagement', 'flag'),
  unflagFeedback
);

// Delete Feedback (Protected)
router.delete(
  '/feedback/:feedbackId',
  adminAuth,
  checkPermission('feedbackManagement', 'delete'),
  deleteFeedback
);

/**
 * ==================== NOTIFICATION MANAGEMENT ROUTES ====================
 */

// Get All Notifications (Protected)
router.get(
  '/notifications',
  adminAuth,
  checkPermission('notificationManagement', 'view'),
  getAllNotifications
);

// Get Notification Details (Protected)
router.get(
  '/notifications/:notificationId',
  adminAuth,
  checkPermission('notificationManagement', 'view'),
  getNotificationDetails
);

// Send Notification to Patient (Protected)
router.post(
  '/notifications/send-patient',
  adminAuth,
  checkPermission('notificationManagement', 'send'),
  sendNotificationToPatient
);

// Send System-Wide Notification (Protected - Super Admin Only)
router.post(
  '/notifications/send-system-wide',
  adminAuth,
  checkPermission('notificationManagement', 'sendSystemWide'),
  sendSystemWideNotification
);

// Send Bulk Notifications (Protected)
router.post(
  '/notifications/send-bulk',
  adminAuth,
  checkPermission('notificationManagement', 'send'),
  sendBulkNotifications
);

// Delete Notification (Protected)
router.delete(
  '/notifications/:notificationId',
  adminAuth,
  checkPermission('notificationManagement', 'view'),
  deleteNotification
);

// Get Notification Statistics (Protected)
router.get(
  '/notifications/stats/overview',
  adminAuth,
  checkPermission('notificationManagement', 'view'),
  getNotificationStats
);

export default router;
