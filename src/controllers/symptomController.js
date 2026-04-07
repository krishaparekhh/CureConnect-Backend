import SymptomRecord from '../models/SymptomRecord.js';

/**
 * AI Symptom Checker - Rule-based Analysis
 */
const symptomDatabase = {
  Fever: {
    conditions: [
      { name: 'Common Cold', probability: 40, description: 'Viral infection with fever, cough, and congestion' },
      { name: 'Influenza', probability: 35, description: 'Flu - viral infection with sudden fever and body aches' },
      { name: 'COVID-19', probability: 20, description: 'Coronavirus infection' },
      { name: 'Bacterial Infection', probability: 25, description: 'Various bacterial infections can cause fever' },
    ],
  },
  'Sore Throat': {
    conditions: [
      { name: 'Throat Infection', probability: 50, description: 'Streptococcal or viral throat infection' },
      { name: 'Tonsillitis', probability: 30, description: 'Inflammation of the tonsils' },
      { name: 'Common Cold', probability: 25, description: 'Viral infection' },
    ],
  },
  'Chest Pain': {
    conditions: [
      { name: 'Heart Condition', probability: 40, description: 'Cardiac-related chest pain - URGENT' },
      { name: 'Muscle Strain', probability: 30, description: 'Musculoskeletal chest pain' },
      { name: 'Acid Reflux', probability: 20, description: 'GERD-related chest pain' },
    ],
  },
  'Headache': {
    conditions: [
      { name: 'Tension Headache', probability: 50, description: 'Most common type of headache' },
      { name: 'Migraine', probability: 30, description: 'Severe headache with nausea' },
      { name: 'Meningitis', probability: 15, description: 'Serious infection - check for fever and stiff neck' },
    ],
  },
  'Cough': {
    conditions: [
      { name: 'Common Cold', probability: 45, description: 'Viral respiratory infection' },
      { name: 'Asthma', probability: 30, description: 'Chronic respiratory condition' },
      { name: 'Pneumonia', probability: 20, description: 'Lower respiratory tract infection' },
      { name: 'Tuberculosis', probability: 10, description: 'Persistent cough lasting > 3 weeks' },
    ],
  },
  'Shortness of Breath': {
    conditions: [
      { name: 'Asthma', probability: 40, description: 'Chronic respiratory condition' },
      { name: 'Anxiety', probability: 25, description: 'Panic attacks can cause breathlessness' },
      { name: 'Heart Disease', probability: 25, description: 'Cardiac-related breathlessness - URGENT' },
      { name: 'Pneumonia', probability: 20, description: 'Lung infection' },
    ],
  },
};

/**
 * Analyze Symptoms using Rule-based Logic
 */
const analyzeSymptoms = (symptoms, severity) => {
  const conditions = new Map();

  symptoms.forEach((symptom) => {
    const symptomData = symptomDatabase[symptom];
    if (symptomData) {
      symptomData.conditions.forEach((condition) => {
        const currentProbability = conditions.get(condition.name) || 0;
        conditions.set(condition.name, currentProbability + condition.probability / symptoms.length);
      });
    }
  });

  // Get top 5 conditions sorted by probability
  const sortedConditions = Array.from(conditions.entries())
    .map(([name, probability]) => ({
      name,
      probability: Math.round(probability),
      description: symptomDatabase[symptoms[0]]?.conditions.find((c) => c.name === name)?.description || '',
    }))
    .sort((a, b) => b.probability - a.probability)
    .slice(0, 5);

  // Determine recommended action
  let recommendedAction = 'Home Care';
  let advice = 'Monitor your symptoms. Stay hydrated and get adequate rest.';

  if (severity === 'High') {
    recommendedAction = 'Emergency';
    advice = 'Seek immediate medical attention at the nearest hospital.';
  } else if (severity === 'Medium') {
    recommendedAction = 'Consult Doctor Online';
    advice = 'Schedule an online consultation with a doctor within 24 hours for proper diagnosis.';
  } else if (
    symptoms.includes('Chest Pain') ||
    symptoms.includes('Shortness of Breath') ||
    symptoms.includes('Severe Headache')
  ) {
    recommendedAction = 'Visit Hospital';
    advice = 'Visit a hospital for thorough evaluation.';
  }

  return {
    possibleConditions: sortedConditions,
    recommendedAction,
    advice,
  };
};

/**
 * Submit Symptoms for AI Analysis
 */
export const submitSymptoms = async (req, res) => {
  try {
    const { symptoms, symptomDescription, durationInDays, severity } = req.body;

    // Validation
    if (!symptoms || symptoms.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one symptom must be provided',
      });
    }

    if (!severity || !['Low', 'Medium', 'High'].includes(severity)) {
      return res.status(400).json({
        success: false,
        message: 'Valid severity level (Low, Medium, High) is required',
      });
    }

    // Analyze symptoms
    const aiAnalysis = analyzeSymptoms(symptoms, severity);

    // Create symptom record
    const symptomRecord = new SymptomRecord({
      patientId: req.userId,
      symptoms,
      symptomDescription,
      durationInDays,
      severity,
      aiAnalysis,
    });

    await symptomRecord.save();

    res.status(201).json({
      success: true,
      message: 'Symptoms analyzed successfully',
      analysis: {
        id: symptomRecord._id,
        ...aiAnalysis,
        disclaimer: symptomRecord.aiAnalysis.disclaimer,
      },
    });
  } catch (error) {
    console.error('Symptom analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Error analyzing symptoms',
      error: error.message,
    });
  }
};

/**
 * Get Symptom History
 */
export const getSymptomHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const symptoms = await SymptomRecord.find({ patientId: req.userId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await SymptomRecord.countDocuments({ patientId: req.userId });

    res.status(200).json({
      success: true,
      data: symptoms,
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
      message: 'Error fetching symptom history',
      error: error.message,
    });
  }
};

/**
 * Get Single Symptom Record
 */
export const getSymptomRecord = async (req, res) => {
  try {
    const { id } = req.params;

    const symptomRecord = await SymptomRecord.findOne({
      _id: id,
      patientId: req.userId,
    });

    if (!symptomRecord) {
      return res.status(404).json({
        success: false,
        message: 'Symptom record not found',
      });
    }

    res.status(200).json({
      success: true,
      data: symptomRecord,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching symptom record',
      error: error.message,
    });
  }
};

/**
 * Mark Symptom as Resolved
 */
export const markSymptomResolved = async (req, res) => {
  try {
    const { id } = req.params;
    const { doctorDiagnosis, consultedDoctor } = req.body;

    const symptomRecord = await SymptomRecord.findByIdAndUpdate(
      id,
      {
        resolvedDate: new Date(),
        consultedDoctor: consultedDoctor || true,
        doctorDiagnosis: doctorDiagnosis || undefined,
      },
      { new: true }
    );

    if (!symptomRecord) {
      return res.status(404).json({
        success: false,
        message: 'Symptom record not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Symptom marked as resolved',
      data: symptomRecord,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating symptom record',
      error: error.message,
    });
  }
};
