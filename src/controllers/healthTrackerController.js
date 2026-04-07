import HealthTracker from '../models/HealthTracker.js';

/**
 * Add Health Record
 */
export const addHealthRecord = async (req, res) => {
  try {
    const {
      weight,
      bloodPressure,
      bloodSugar,
      heartRate,
      bodyTemperature,
      mood,
      sleepHours,
      exerciseMinutes,
      waterIntakeGlasses,
      medicationsTaken,
      notes,
      date,
      painLevel,
      painArea,
      energyLevel,
      medicationAdherence,
      symptoms,
    } = req.body;

    const healthRecord = new HealthTracker({
      patientId: req.userId,
      date: date ? new Date(date) : new Date(),
      weight,
      bloodPressure,
      bloodSugar,
      heartRate,
      bodyTemperature,
      mood,
      sleepHours,
      exerciseMinutes,
      waterIntakeGlasses,
      medicationsTaken,
      notes,
      painLevel,
      painArea,
      energyLevel,
      medicationAdherence,
      symptoms,
    });

    await healthRecord.save();

    res.status(201).json({
      success: true,
      message: 'Health record added successfully',
      data: healthRecord,
    });
  } catch (error) {
    console.error('Error adding health record:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding health record',
      error: error.message,
    });
  }
};

/**
 * Get Health Records
 */
export const getHealthRecords = async (req, res) => {
  try {
    const { startDate, endDate, page = 1, limit = 10 } = req.query;

    const filter = { patientId: req.userId };

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    const records = await HealthTracker.find(filter)
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await HealthTracker.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: records,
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
      message: 'Error fetching health records',
      error: error.message,
    });
  }
};

/**
 * Get Health Statistics
 */
export const getHealthStatistics = async (req, res) => {
  try {
    const { period = 'weekly' } = req.query; // weekly, monthly

    const now = new Date();
    let startDate;

    if (period === 'weekly') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === 'monthly') {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const records = await HealthTracker.find({
      patientId: req.userId,
      date: { $gte: startDate },
    }).sort({ date: 1 });

    // Calculate statistics
    const stats = {
      period,
      totalRecords: records.length,
      weight: {
        latest: records[records.length - 1]?.weight,
        average: calculateAverage(records, 'weight.value'),
        trend: calculateTrend(records, 'weight.value'),
      },
      bloodPressure: {
        latest: records[records.length - 1]?.bloodPressure,
        average: calculateAverageBP(records),
      },
      bloodSugar: {
        latest: records[records.length - 1]?.bloodSugar,
        average: calculateAverageBG(records),
      },
      heartRate: {
        latest: records[records.length - 1]?.heartRate,
        average: calculateAverage(records, 'heartRate.value'),
      },
      sleepAverage: calculateAverage(records, 'sleepHours'),
      exerciseAverage: calculateAverage(records, 'exerciseMinutes'),
      painAverage: calculateAverage(records, 'painLevel'),
      energyAverage: calculateAverage(records, 'energyLevel'),
    };

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error calculating health statistics',
      error: error.message,
    });
  }
};

/**
 * Helper Functions
 */
const calculateAverage = (records, field) => {
  const values = records
    .map((r) => getNestedValue(r, field))
    .filter((v) => v !== null && v !== undefined);

  return values.length > 0 ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2) : null;
};

const calculateAverageBP = (records) => {
  const systolic = records
    .map((r) => r.bloodPressure?.systolic)
    .filter((v) => v !== null && v !== undefined);
  const diastolic = records
    .map((r) => r.bloodPressure?.diastolic)
    .filter((v) => v !== null && v !== undefined);

  return {
    systolic: systolic.length > 0 ? (systolic.reduce((a, b) => a + b, 0) / systolic.length).toFixed(0) : null,
    diastolic: diastolic.length > 0 ? (diastolic.reduce((a, b) => a + b, 0) / diastolic.length).toFixed(0) : null,
  };
};

const calculateAverageBG = (records) => {
  const fasting = records
    .map((r) => r.bloodSugar?.fasting)
    .filter((v) => v !== null && v !== undefined);
  const postMeal = records
    .map((r) => r.bloodSugar?.postMeal)
    .filter((v) => v !== null && v !== undefined);

  return {
    fasting: fasting.length > 0 ? (fasting.reduce((a, b) => a + b, 0) / fasting.length).toFixed(0) : null,
    postMeal: postMeal.length > 0 ? (postMeal.reduce((a, b) => a + b, 0) / postMeal.length).toFixed(0) : null,
  };
};

const calculateTrend = (records, field) => {
  if (records.length < 2) return 'Insufficient data';

  const firstValue = getNestedValue(records[0], field);
  const lastValue = getNestedValue(records[records.length - 1], field);

  if (firstValue === null || lastValue === null) return 'Insufficient data';

  return lastValue > firstValue ? 'Increasing' : lastValue < firstValue ? 'Decreasing' : 'Stable';
};

const getNestedValue = (obj, path) => {
  return path.split('.').reduce((current, prop) => current?.[prop], obj);
};

/**
 * Update Health Record
 */
export const updateHealthRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const record = await HealthTracker.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Health record not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Health record updated successfully',
      data: record,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating health record',
      error: error.message,
    });
  }
};

/**
 * Weekly summary for charts and simple insights
 */
export const getWeeklySummary = async (req, res) => {
  try {
    const now = new Date();
    const startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const records = await HealthTracker.find({
      patientId: req.userId,
      date: { $gte: startDate },
    }).sort({ date: 1 });

    const painValues = records.map((r) => r.painLevel).filter((v) => v != null);
    const painAverage =
      painValues.length > 0
        ? (painValues.reduce((a, b) => a + b, 0) / painValues.length).toFixed(1)
        : null;

    // simple mood trend: compare first and last recorded mood index
    const moodOrder = ['Poor', 'Fair', 'Good', 'Excellent'];
    let moodTrend = 'Stable';
    if (records.length >= 2) {
      const firstMood = records[0].mood;
      const lastMood = records[records.length - 1].mood;
      if (firstMood && lastMood) {
        const firstIndex = moodOrder.indexOf(firstMood);
        const lastIndex = moodOrder.indexOf(lastMood);
        if (lastIndex > firstIndex) moodTrend = 'Improving';
        else if (lastIndex < firstIndex) moodTrend = 'Worsening';
      }
    }

    // sleep consistency = percentage of days with records where sleepHours is within 1 hour of average
    const sleepVals = records.map((r) => r.sleepHours).filter((v) => v != null);
    let sleepConsistency = null;
    if (sleepVals.length > 0) {
      const avgSleep = sleepVals.reduce((a, b) => a + b, 0) / sleepVals.length;
      const consistentDays = sleepVals.filter((v) => Math.abs(v - avgSleep) <= 1).length;
      sleepConsistency = ((consistentDays / sleepVals.length) * 100).toFixed(0) + '%';
    }

    res.status(200).json({
      success: true,
      data: {
        painAverage,
        moodTrend,
        sleepConsistency,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching weekly summary',
      error: error.message,
    });
  }
};

/**
 * Delete Health Record
 */
export const deleteHealthRecord = async (req, res) => {
  try {
    const { id } = req.params;

    const record = await HealthTracker.findByIdAndDelete(id);

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Health record not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Health record deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting health record',
      error: error.message,
    });
  }
};
