import Notification from '../models/Notification.js';
import Patient from '../models/Patient.js';
import Admin from '../models/Admin.js';

/**
 * Get All Notifications
 * GET /api/admin/notifications
 * Query: ?page=1&limit=20&type=all
 */
export const getAllNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 20, type = 'all' } = req.query;

    let query = {};
    if (type !== 'all') {
      query.type = type;
    }

    const skip = (page - 1) * limit;
    const total = await Notification.countDocuments(query);
    const notifications = await Notification.find(query)
      .populate('patientId', 'firstName lastName email')
      .select('_id type title message priority isRead createdAt patientId')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
      notifications,
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching notifications',
      error: error.message,
    });
  }
};

/**
 * Send Notification to Specific Patient
 * POST /api/admin/notifications/send-patient
 * Body: { patientId, title, message, type, priority, sentVia }
 */
export const sendNotificationToPatient = async (req, res) => {
  try {
    const { patientId, title, message, type, priority, sentVia } = req.body;

    // Validation
    if (!patientId || !title || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide patientId, title, and message',
      });
    }

    // Check if patient exists
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    // Create notification
    const notification = await Notification.create({
      patientId,
      type: type || 'General',
      title,
      message,
      priority: priority || 'Medium',
      sentVia: sentVia || ['InApp'],
    });

    // Log activity
    const admin = await Admin.findById(req.admin.id);
    await admin.logActivity('SEND_NOTIFICATION', 'Notification', notification._id, {
      patientId,
      title,
    });

    res.status(201).json({
      success: true,
      message: 'Notification sent successfully',
      notification,
    });
  } catch (error) {
    console.error('Send notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error sending notification',
      error: error.message,
    });
  }
};

/**
 * Send System-Wide Notification (to all patients)
 * POST /api/admin/notifications/send-system-wide
 * Body: { title, message, type, priority }
 */
export const sendSystemWideNotification = async (req, res) => {
  try {
    const { title, message, type, priority } = req.body;

    // Validation
    if (!title || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title and message',
      });
    }

    // Get all active patients
    const patients = await Patient.find({ isActive: true }).select('_id');

    if (patients.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No active patients found',
      });
    }

    // Create notifications for all patients
    const notifications = await Notification.insertMany(
      patients.map((patient) => ({
        patientId: patient._id,
        type: type || 'SystemNotification',
        title,
        message,
        priority: priority || 'High',
        sentVia: ['InApp', 'Email'],
      }))
    );

    // Log activity
    const admin = await Admin.findById(req.admin.id);
    await admin.logActivity('SEND_SYSTEM_NOTIFICATION', 'Notification', null, {
      title,
      recipientCount: patients.length,
    });

    res.status(201).json({
      success: true,
      message: `System-wide notification sent to ${patients.length} patients`,
      notificationCount: notifications.length,
    });
  } catch (error) {
    console.error('Send system-wide notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error sending system-wide notification',
      error: error.message,
    });
  }
};

/**
 * Send Bulk Notifications
 * POST /api/admin/notifications/send-bulk
 * Body: { patientIds, title, message, type, priority }
 */
export const sendBulkNotifications = async (req, res) => {
  try {
    const { patientIds, title, message, type, priority } = req.body;

    // Validation
    if (!patientIds || patientIds.length === 0 || !title || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide patientIds, title, and message',
      });
    }

    // Verify patients exist
    const patients = await Patient.find({ _id: { $in: patientIds } }).select('_id');

    if (patients.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No patients found with provided IDs',
      });
    }

    // Create notifications
    const notifications = await Notification.insertMany(
      patients.map((patient) => ({
        patientId: patient._id,
        type: type || 'General',
        title,
        message,
        priority: priority || 'Medium',
        sentVia: ['InApp'],
      }))
    );

    // Log activity
    const admin = await Admin.findById(req.admin.id);
    await admin.logActivity('SEND_BULK_NOTIFICATION', 'Notification', null, {
      recipientCount: patients.length,
      title,
    });

    res.status(201).json({
      success: true,
      message: `Notification sent to ${patients.length} patients`,
      notificationCount: notifications.length,
    });
  } catch (error) {
    console.error('Send bulk notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error sending bulk notifications',
      error: error.message,
    });
  }
};

/**
 * Get Notification Details
 * GET /api/admin/notifications/:notificationId
 */
export const getNotificationDetails = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.notificationId).populate(
      'patientId',
      'firstName lastName email phone'
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    res.status(200).json({
      success: true,
      notification,
    });
  } catch (error) {
    console.error('Get notification details error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching notification',
      error: error.message,
    });
  }
};

/**
 * Delete Notification
 * DELETE /api/admin/notifications/:notificationId
 */
export const deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findByIdAndDelete(req.params.notificationId);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    // Log activity
    const admin = await Admin.findById(req.admin.id);
    await admin.logActivity('DELETE_NOTIFICATION', 'Notification', notification._id);

    res.status(200).json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting notification',
      error: error.message,
    });
  }
};

/**
 * Get Notification Statistics
 * GET /api/admin/notifications/stats/overview
 */
export const getNotificationStats = async (req, res) => {
  try {
    const totalNotifications = await Notification.countDocuments();
    const readNotifications = await Notification.countDocuments({ isRead: true });
    const unreadNotifications = await Notification.countDocuments({ isRead: false });

    // Notifications by type
    const byType = await Notification.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
        },
      },
    ]);

    // Notifications by priority
    const byPriority = await Notification.aggregate([
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 },
        },
      },
    ]);

    // Recent 7 days trend
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);

    const trend = await Notification.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    res.status(200).json({
      success: true,
      statistics: {
        total: totalNotifications,
        read: readNotifications,
        unread: unreadNotifications,
        byType,
        byPriority,
        trend,
      },
    });
  } catch (error) {
    console.error('Get notification stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching statistics',
      error: error.message,
    });
  }
};
