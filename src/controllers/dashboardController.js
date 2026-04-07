import Patient from '../models/Patient.js';
import SymptomRecord from '../models/SymptomRecord.js';
import HealthTracker from '../models/HealthTracker.js';
import Feedback from '../models/Feedback.js';

/**
 * Get Dashboard Summary
 */
export const getDashboardSummary = async (req, res) => {
  try {
    // Get patient details
    const patient = await Patient.findById(req.userId);

    // Get recent health records
    const recentHealthRecords = await HealthTracker.find({
      patientId: req.userId,
    })
      .sort({ date: -1 })
      .limit(5);

    // Get recent symptom checks
    const recentSymptoms = await SymptomRecord.find({
      patientId: req.userId,
    })
      .sort({ createdAt: -1 })
      .limit(3);

    // Get health summary
    const latestHealthRecord = recentHealthRecords[0];
    const healthSummary = {
      weight: latestHealthRecord?.weight,
      bloodPressure: latestHealthRecord?.bloodPressure,
      bloodSugar: latestHealthRecord?.bloodSugar,
      heartRate: latestHealthRecord?.heartRate,
      lastUpdated: latestHealthRecord?.date,
    };

    const totalFeedbacks = await Feedback.countDocuments({
      patientId: req.userId,
    });

    // Get recent activity
    const recentActivity = [
      ...recentSymptoms.map((s) => ({
        type: 'Symptom Check',
        description: `Checked symptoms: ${s.symptoms.join(', ')}`,
        date: s.createdAt,
        severity: s.severity,
      })),
      ...recentHealthRecords.map((h) => ({
        type: 'Health Record',
        description: 'Added health metrics',
        date: h.date,
      })),
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);

    res.status(200).json({
      success: true,
      data: {
        welcomeMessage: `Welcome, ${patient.firstName}!`,
        patient: {
          id: patient._id,
          firstName: patient.firstName,
          lastName: patient.lastName,
          email: patient.email,
          bloodGroup: patient.bloodGroup,
          dateOfBirth: patient.dateOfBirth,
        },
        healthSummary,
        recentActivity,
        statistics: {
          totalFeedbacks,
          totalSymptomChecks: await SymptomRecord.countDocuments({
            patientId: req.userId,
          }),
          healthRecordsCount: await HealthTracker.countDocuments({
            patientId: req.userId,
          }),
        },
      },
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard summary',
      error: error.message,
    });
  }
};

/**
 * Get Health Overview
 */
export const getHealthOverview = async (req, res) => {
  try {
    const patient = await Patient.findById(req.userId);
    const recentRecords = await HealthTracker.find({
      patientId: req.userId,
    })
      .sort({ date: -1 })
      .limit(10);

    const healthOverview = {
      patientName: `${patient.firstName} ${patient.lastName}`,
      bloodGroup: patient.bloodGroup,
      allergies: patient.allergies || [],
      medicalHistory: patient.medicalHistory || [],
      recentMetrics: {
        weight: recentRecords[0]?.weight,
        bloodPressure: recentRecords[0]?.bloodPressure,
        bloodSugar: recentRecords[0]?.bloodSugar,
        heartRate: recentRecords[0]?.heartRate,
        temperature: recentRecords[0]?.bodyTemperature,
      },
      trends: {
        weight: recentRecords.length > 1 ? 'Stable' : 'No data',
        bloodPressure: recentRecords.length > 1 ? 'Stable' : 'No data',
      },
    };

    res.status(200).json({
      success: true,
      data: healthOverview,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching health overview',
      error: error.message,
    });
  }
};
