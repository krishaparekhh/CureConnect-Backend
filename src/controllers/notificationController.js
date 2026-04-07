import Notification from '../models/Notification.js';

/**
 * Get Patient Notifications
 */
export const getNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 10, isRead, appointmentId } = req.query;

    const filter = { patientId: req.userId };
    if (isRead !== undefined) {
      filter.isRead = isRead === 'true';
    }
    if (appointmentId) {
      // notifications relating to a specific appointment
      filter['relatedEntity.entityType'] = 'Appointment';
      filter['relatedEntity.entityId'] = appointmentId;
    }

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Notification.countDocuments(filter);
    const unreadCount = await Notification.countDocuments({
      patientId: req.userId,
      isRead: false,
    });

    res.status(200).json({
      success: true,
      data: notifications,
      unreadCount,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching notifications',
      error: error.message,
    });
  }
};

/**
 * Mark Notification as Read
 */
export const markNotificationAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    const notification = await Notification.findByIdAndUpdate(
      id,
      {
        isRead: true,
        readAt: new Date(),
      },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    res.status(200).json({
      success: true,
      data: notification,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error marking notification as read',
      error: error.message,
    });
  }
};

/**
 * Mark All Notifications as Read
 */
export const markAllNotificationsAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { patientId: req.userId, isRead: false },
      {
        isRead: true,
        readAt: new Date(),
      }
    );

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error marking notifications as read',
      error: error.message,
    });
  }
};

/**
 * Delete Notification
 */
export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;

    await Notification.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Notification deleted',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting notification',
      error: error.message,
    });
  }
};

/**
 * Create Notification (Internal Use)
 */
export const createNotification = async (patientId, type, title, message, priority, relatedEntity, sentVia) => {
  try {
    const notification = new Notification({
      patientId,
      type,
      title,
      message,
      priority: priority || 'Medium',
      relatedEntity,
      sentVia: sentVia || ['InApp'],
    });

    await notification.save();
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    return null;
  }
};

/**
 * Get Health Tips (AI-based)
 */
export const getHealthTips = async (req, res) => {
  try {
    const healthTips = [
      {
        id: 1,
        title: 'Stay Hydrated',
        description: 'Drink at least 8-10 glasses of water daily to maintain proper hydration and support body functions.',
        icon: '💧',
        category: 'Hydration',
      },
      {
        id: 2,
        title: 'Exercise Regularly',
        description: 'Aim for 30 minutes of moderate exercise daily. Walking, jogging, or yoga are great options.',
        icon: '🏃',
        category: 'Fitness',
      },
      {
        id: 3,
        title: 'Eat Balanced Diet',
        description: 'Include fruits, vegetables, lean proteins, and whole grains in your daily meals.',
        icon: '🥗',
        category: 'Nutrition',
      },
      {
        id: 4,
        title: 'Get Enough Sleep',
        description: 'Aim for 7-9 hours of quality sleep each night for better health and immunity.',
        icon: '😴',
        category: 'Sleep',
      },
      {
        id: 5,
        title: 'Manage Stress',
        description: 'Practice meditation, deep breathing, or yoga to reduce stress and anxiety.',
        icon: '🧘',
        category: 'Mental Health',
      },
      {
        id: 6,
        title: 'Regular Health Checkups',
        description: 'Schedule regular health checkups to detect health issues early.',
        icon: '🏥',
        category: 'Prevention',
      },
      {
        id: 7,
        title: 'Limit Screen Time',
        description: 'Reduce screen time, especially before bed, to improve sleep quality.',
        icon: '📱',
        category: 'Lifestyle',
      },
      {
        id: 8,
        title: 'Wash Hands Regularly',
        description: 'Wash hands frequently, especially before eating and after using the restroom.',
        icon: '🧼',
        category: 'Hygiene',
      },
    ];

    // Return a random tip each time
    const randomTip = healthTips[Math.floor(Math.random() * healthTips.length)];

    res.status(200).json({
      success: true,
      data: randomTip,
      allTips: healthTips,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching health tips',
      error: error.message,
    });
  }
};
