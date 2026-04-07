import Patient from '../models/Patient.js';
import Hospital from '../models/Hospital.js';
import Feedback from '../models/Feedback.js';
import Notification from '../models/Notification.js';
import Admin from '../models/Admin.js';
import Appointment from '../models/Appointment.js';

/**
 * Get Dashboard Summary
 * GET /api/admin/dashboard/summary
 */
export const getDashboardSummary = async (req, res) => {
  try {
    // Count statistics
    const totalPatients = await Patient.countDocuments({ isActive: true });
    const inactivePatients = await Patient.countDocuments({ isActive: false });
    const totalHospitals = await Hospital.countDocuments();
    const verifiedHospitals = await Hospital.countDocuments({ isAyushmanVerified: true });
    const totalFeedback = await Feedback.countDocuments();
    const flaggedFeedback = await Feedback.countDocuments({ isFlagged: true });
    const averageRating = await Feedback.aggregate([
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$overallRating' },
        },
      },
    ]);

    // Recent patients
    const recentPatients = await Patient.find()
      .select('_id firstName lastName email createdAt')
      .limit(5)
      .sort({ createdAt: -1 });

    // Low-rated hospitals
    const lowRatedHospitals = await Hospital.find({
      averageRating: { $lt: 3.0 },
    })
      .select('_id name averageRating totalReviews city')
      .limit(5);

    const totalAppointments = await Appointment.countDocuments();
    const pendingAppointments = await Appointment.countDocuments({
      status: { $in: ['Scheduled', 'Confirmed'] },
    });
    const upcomingAppointments = await Appointment.find({
      appointmentDate: { $gte: new Date() },
      status: { $in: ['Scheduled', 'Confirmed'] },
    })
      .populate('patientId', 'firstName lastName')
      .populate('hospitalId', 'name')
      .sort({ appointmentDate: 1 })
      .limit(5);

    res.status(200).json({
      success: true,
      summary: {
        patients: {
          total: totalPatients,
          inactive: inactivePatients,
        },
        hospitals: {
          total: totalHospitals,
          verified: verifiedHospitals,
        },
        appointments: {
          total: totalAppointments,
          pending: pendingAppointments,
        },
        feedback: {
          total: totalFeedback,
          flagged: flaggedFeedback,
          averageRating: averageRating[0]?.avgRating?.toFixed(2) || 0,
        },
      },
      upcomingAppointments,
      recentPatients,
      lowRatedHospitals,
    });
  } catch (error) {
    console.error('Get dashboard summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching dashboard summary',
      error: error.message,
    });
  }
};

/**
 * Get System Activity
 * GET /api/admin/dashboard/activity
 * Query: ?days=7&limit=20
 */
export const getSystemActivity = async (req, res) => {
  try {
    const { days = 7, limit = 20 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    const limitNum = parseInt(limit) || 20;

    // Get recent logins from all admins
    const adminLogins = await Admin.aggregate([
      {
        $unwind: '$loginHistory',
      },
      {
        $match: {
          'loginHistory.timestamp': { $gte: startDate },
        },
      },
      {
        $project: {
          fullName: 1,
          email: 1,
          timestamp: '$loginHistory.timestamp',
          ipAddress: '$loginHistory.ipAddress',
          activity: 'Login',
        },
      },
      {
        $sort: { timestamp: -1 },
      },
      {
        $limit: limitNum,
      },
    ]);

    // Get recent activities from admin logs
    const adminActivities = await Admin.aggregate([
      {
        $unwind: '$activityLog',
      },
      {
        $match: {
          'activityLog.timestamp': { $gte: startDate },
        },
      },
      {
        $project: {
          fullName: 1,
          email: 1,
          timestamp: '$activityLog.timestamp',
          action: '$activityLog.action',
          entity: '$activityLog.entity',
          activity: '$activityLog.action',
        },
      },
      {
        $sort: { timestamp: -1 },
      },
      {
        $limit: limitNum,
      },
    ]);

    // Get recent patient activities
    const patientActivities = await Appointment.find({
      createdAt: { $gte: startDate },
    })
      .populate('patientId', 'firstName lastName')
      .select('createdAt status reason patientId')
      .limit(limitNum)
      .sort({ createdAt: -1 });

    // Combine and sort all activities
    const allActivities = [
      ...adminLogins.map((log) => ({
        type: 'Admin Login',
        user: log.fullName,
        timestamp: log.timestamp,
        ipAddress: log.ipAddress,
      })),
      ...adminActivities.map((log) => ({
        type: 'Admin Action',
        user: log.fullName,
        action: log.activity,
        entity: log.entity,
        timestamp: log.timestamp,
      })),
      ...patientActivities.map((apt) => ({
        type: 'Appointment',
        user: apt.patientId?.firstName + ' ' + apt.patientId?.lastName,
        action: `${apt.status}`,
        timestamp: apt.createdAt,
      })),
    ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.status(200).json({
      success: true,
      activities: allActivities.slice(0, limit),
      period: {
        days: parseInt(days),
        startDate,
        endDate: new Date(),
      },
    });
  } catch (error) {
    console.error('Get activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching activity',
      error: error.message,
    });
  }
};

/**
 * Get All Admin Users
 * GET /api/admin/dashboard/admins
 * Query: ?page=1&limit=10&role=all
 */
export const getAllAdmins = async (req, res) => {
  try {
    const { page = 1, limit = 10, role = 'all' } = req.query;

    let query = {};

    if (role !== 'all') {
      query.role = role;
    }

    const skip = (page - 1) * limit;
    const total = await Admin.countDocuments(query);
    const admins = await Admin.find(query)
      .select('_id firstName lastName email role isActive lastLogin createdAt')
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
      admins,
    });
  } catch (error) {
    console.error('Get admins error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching admins',
      error: error.message,
    });
  }
};

/**
 * Create New Admin User (Super Admin Only)
 * POST /api/admin/dashboard/admins
 */
export const createAdmin = async (req, res) => {
  try {
    const { firstName, lastName, email, phone, password, role, department } = req.body;

    // Validation
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields',
      });
    }

    // Check if email already exists
    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists',
      });
    }

    // Set default permissions based on role
    let permissions = {};
    if (role === 'Super Admin') {
      permissions = {
        patientManagement: { view: true, enable: true, disable: true, delete: true },
        hospitalManagement: {
          view: true,
          add: true,
          edit: true,
          delete: true,
          verifyAyushman: true,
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
          delete: true,
        },
        notificationManagement: {
          view: true,
          send: true,
          sendSystemWide: true,
        },
        systemMonitoring: {
          view: true,
          viewLogs: true,
        },
      };
    } else if (role === 'Admin') {
      permissions = {
        patientManagement: { view: true, enable: true, disable: true, delete: false },
        hospitalManagement: { view: true, add: true, edit: true, delete: false, verifyAyushman: false },
        appointmentManagement: { view: true, approve: true, reschedule: true, cancel: true },
        feedbackManagement: { view: true, flag: true, delete: false },
        notificationManagement: { view: true, send: true, sendSystemWide: false },
        systemMonitoring: { view: true, viewLogs: false },
      };
    } else {
      // Moderator
      permissions = {
        patientManagement: { view: true, enable: false, disable: false, delete: false },
        hospitalManagement: { view: true, add: false, edit: false, delete: false, verifyAyushman: false },
        appointmentManagement: { view: true, approve: false, reschedule: false, cancel: false },
        feedbackManagement: { view: true, flag: true, delete: false },
        notificationManagement: { view: true, send: false, sendSystemWide: false },
        systemMonitoring: { view: true, viewLogs: false },
      };
    }

    // Create admin
    const admin = await Admin.create({
      firstName,
      lastName,
      email,
      phone,
      password,
      role,
      department: department || 'Operations',
      permissions,
    });

    // Log activity
    const createdBy = await Admin.findById(req.admin.id);
    await createdBy.logActivity('CREATE_ADMIN', 'Admin', admin._id, {
      email,
      role,
    });

    // Remove password from response
    admin.password = undefined;

    res.status(201).json({
      success: true,
      message: 'Admin created successfully',
      admin: {
        id: admin._id,
        fullName: admin.fullName,
        email: admin.email,
        role: admin.role,
        department: admin.department,
      },
    });
  } catch (error) {
    console.error('Create admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating admin',
      error: error.message,
    });
  }
};

/**
 * Update Admin User
 * PUT /api/admin/dashboard/admins/:adminId
 */
export const updateAdmin = async (req, res) => {
  try {
    const { firstName, lastName, phone, department, role } = req.body;

    const admin = await Admin.findByIdAndUpdate(
      req.params.adminId,
      {
        $set: {
          firstName,
          lastName,
          phone,
          department,
          role,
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
    const updatedBy = await Admin.findById(req.admin.id);
    await updatedBy.logActivity('UPDATE_ADMIN', 'Admin', admin._id, {
      firstName,
      lastName,
      role,
    });

    res.status(200).json({
      success: true,
      message: 'Admin updated successfully',
      admin: {
        id: admin._id,
        fullName: admin.fullName,
        email: admin.email,
        role: admin.role,
        department: admin.department,
      },
    });
  } catch (error) {
    console.error('Update admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating admin',
      error: error.message,
    });
  }
};

/**
 * Deactivate Admin User
 * PUT /api/admin/dashboard/admins/:adminId/deactivate
 */
export const deactivateAdmin = async (req, res) => {
  try {
    const admin = await Admin.findByIdAndUpdate(
      req.params.adminId,
      { $set: { isActive: false } },
      { new: true }
    );

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found',
      });
    }

    // Log activity
    const deactivatedBy = await Admin.findById(req.admin.id);
    await deactivatedBy.logActivity('DEACTIVATE_ADMIN', 'Admin', admin._id);

    res.status(200).json({
      success: true,
      message: 'Admin deactivated successfully',
    });
  } catch (error) {
    console.error('Deactivate admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deactivating admin',
      error: error.message,
    });
  }
};

/**
 * Get Statistics
 * GET /api/admin/dashboard/statistics
 * Query: ?period=month
 */
export const getStatistics = async (req, res) => {
  try {
    const { period = 'month' } = req.query;

    let days = 30;
    if (period === 'week') days = 7;
    else if (period === 'year') days = 365;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Patient growth
    const patientGrowth = await Patient.aggregate([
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

    // Appointment trend
    const appointmentTrend = await Appointment.aggregate([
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

    // Top hospitals by appointment count
    const topHospitals = await Appointment.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: '$hospitalId',
          appointmentCount: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'hospitals',
          localField: '_id',
          foreignField: '_id',
          as: 'hospital',
        },
      },
      {
        $unwind: '$hospital',
      },
      {
        $project: {
          _id: 0,
          hospitalName: '$hospital.name',
          appointmentCount: 1,
        },
      },
      {
        $sort: { appointmentCount: -1 },
      },
      {
        $limit: 5,
      },
    ]);

    res.status(200).json({
      success: true,
      period,
      statistics: {
        patientGrowth,
        appointmentTrend,
        topHospitals,
      },
    });
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching statistics',
      error: error.message,
    });
  }
};
