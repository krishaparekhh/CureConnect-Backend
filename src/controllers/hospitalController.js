import Hospital from '../models/Hospital.js';

/**
 * Search Hospitals by Location
 */
export const searchHospitals = async (req, res) => {
  try {
    const {
      city,
      state,
      specialty,
      isAyushman,
      page = 1,
      limit = 10,
    } = req.query;

    const filter = { isActive: true, isVerified: true };

    if (city) filter['address.city'] = { $regex: city, $options: 'i' };
    if (state) filter['address.state'] = { $regex: state, $options: 'i' };
    if (specialty) filter.specialties = specialty;
    if (isAyushman === 'true') filter.isAyushmanVerified = true;

    console.log('searchHospitals filter:', filter, 'page', page, 'limit', limit);
    const hospitals = await Hospital.find(filter)
      .select('name address phone email website specialties averageRating totalReviews isAyushmanVerified ayushmanCertificateNumber totalBeds icuBeds establishedYear amenities operatingHours coordinates')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Hospital.countDocuments(filter);
    console.log('searchHospitals returned', hospitals.length, 'records (total:', total + ')');

    res.status(200).json({
      success: true,
      data: hospitals,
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
      message: 'Error searching hospitals',
      error: error.message,
    });
  }
};

// return distinct cities and states for dropdowns
export const getHospitalLocations = async (req, res) => {
  try {
    const match = { isActive: true, isVerified: true };
    const cities = await Hospital.distinct('address.city', match);
    const states = await Hospital.distinct('address.state', match);
    res.status(200).json({ success: true, data: { cities, states } });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching hospital locations',
      error: error.message,
    });
  }
};

/**
 * Get all hospitals (no isActive/isVerified filter)
 */
export const getAllHospitals = async (req, res) => {
  try {
    const hospitals = await Hospital.find({})
      .select('name address phone email website specialties averageRating totalReviews isAyushmanVerified ayushmanCertificateNumber totalBeds icuBeds establishedYear amenities operatingHours coordinates isActive isVerified')
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      data: hospitals,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching all hospitals',
      error: error.message,
    });
  }
};

/**
 * Get Hospital Details
 */
export const getHospitalDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const hospital = await Hospital.findById(id);

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found',
      });
    }

    res.status(200).json({
      success: true,
      data: hospital,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching hospital details',
      error: error.message,
    });
  }
};

/**
 * Get Nearby Hospitals (using coordinates)
 */
export const getNearbyHospitals = async (req, res) => {
  try {
    const { longitude, latitude, maxDistance = 5000, page = 1, limit = 10 } = req.query;

    if (!longitude || !latitude) {
      return res.status(400).json({
        success: false,
        message: 'Longitude and latitude are required',
      });
    }

    const hospitals = await Hospital.find({
      isActive: true,
      isVerified: true,
      coordinates: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)],
          },
          $maxDistance: parseInt(maxDistance),
        },
      },
    })
      .select('name address coordinates specialties phone email website averageRating totalReviews isAyushmanVerified ayushmanCertificateNumber totalBeds icuBeds establishedYear amenities operatingHours')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Hospital.countDocuments({
      isActive: true,
      coordinates: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)],
          },
          $maxDistance: parseInt(maxDistance),
        },
      },
    });

    res.status(200).json({
      success: true,
      data: hospitals,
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
      message: 'Error fetching nearby hospitals',
      error: error.message,
    });
  }
};

/**
 * Get Ayushman Verified Hospitals
 */
export const getAyushmanHospitals = async (req, res) => {
  try {
    const { city, specialty, page = 1, limit = 10 } = req.query;

    const filter = {
      isAyushmanVerified: true,
      isActive: true,
      isVerified: true,
    };

    if (city) filter['address.city'] = { $regex: city, $options: 'i' };
    if (specialty) filter.specialties = specialty;

    const hospitals = await Hospital.find(filter)
      .select('name address specialties phone email website averageRating totalReviews ayushmanCertificateNumber totalBeds icuBeds establishedYear amenities operatingHours coordinates')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Hospital.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: hospitals,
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
      message: 'Error fetching Ayushman verified hospitals',
      error: error.message,
    });
  }
};

/**
 * Filter Hospitals by Specialty
 */
export const filterBySpecialty = async (req, res) => {
  try {
    const { specialty, page = 1, limit = 10 } = req.query;

    if (!specialty) {
      return res.status(400).json({
        success: false,
        message: 'Specialty is required',
      });
    }

    const hospitals = await Hospital.find({
      specialties: specialty,
      isActive: true,
      isVerified: true,
    })
      .select('name address specialties phone email website averageRating totalReviews isAyushmanVerified ayushmanCertificateNumber totalBeds icuBeds establishedYear amenities operatingHours coordinates')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Hospital.countDocuments({
      specialties: specialty,
      isActive: true,
      isVerified: true,
    });

    res.status(200).json({
      success: true,
      data: hospitals,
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
      message: 'Error filtering hospitals by specialty',
      error: error.message,
    });
  }
};
