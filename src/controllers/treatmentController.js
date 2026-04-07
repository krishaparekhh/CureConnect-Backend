import TreatmentInformation from '../models/TreatmentInformation.js';

/**
 * Get All Treatment Information
 */
export const getTreatmentInformation = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;

    const filter = { isApproved: true };

    if (search) {
      filter.diseaseName = { $regex: search, $options: 'i' };
    }

    const treatments = await TreatmentInformation.find(filter)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ diseaseName: 1 });

    const total = await TreatmentInformation.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: treatments,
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
      message: 'Error fetching treatment information',
      error: error.message,
    });
  }
};

/**
 * Search Treatment by Disease Name
 */
export const searchTreatment = async (req, res) => {
  try {
    const { disease } = req.query;

    if (!disease) {
      return res.status(400).json({
        success: false,
        message: 'Disease name is required',
      });
    }

    const treatment = await TreatmentInformation.findOne({
      diseaseName: { $regex: disease, $options: 'i' },
      isApproved: true,
    });

    if (!treatment) {
      return res.status(404).json({
        success: false,
        message: 'Treatment information not found for this disease',
      });
    }

    res.status(200).json({
      success: true,
      data: treatment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error searching treatment information',
      error: error.message,
    });
  }
};

/**
 * Get Treatment by ID
 */
export const getTreatmentById = async (req, res) => {
  try {
    const { id } = req.params;

    const treatment = await TreatmentInformation.findById(id);

    if (!treatment) {
      return res.status(404).json({
        success: false,
        message: 'Treatment information not found',
      });
    }

    res.status(200).json({
      success: true,
      data: treatment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching treatment information',
      error: error.message,
    });
  }
};

/**
 * Get Similar Diseases
 */
export const getSimilarDiseases = async (req, res) => {
  try {
    const { disease } = req.query;

    if (!disease) {
      return res.status(400).json({
        success: false,
        message: 'Disease name is required',
      });
    }

    const diseases = await TreatmentInformation.find({
      diseaseName: { $regex: disease, $options: 'i' },
      isApproved: true,
    })
      .select('diseaseName description severity symptoms')
      .limit(5);

    res.status(200).json({
      success: true,
      data: diseases,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching similar diseases',
      error: error.message,
    });
  }
};
