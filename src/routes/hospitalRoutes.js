import express from 'express';
import {
  searchHospitals,
  getHospitalDetails,
  getNearbyHospitals,
  getAyushmanHospitals,
  filterBySpecialty,
  getHospitalLocations,
  getAllHospitals,
} from '../controllers/hospitalController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

/**
 * Hospital Routes
 */

// Public and protected routes
// hospital search should be accessible to unauthenticated users so the form can load
router.get('/search', searchHospitals);
router.get('/all', getAllHospitals);
router.get('/locations', authMiddleware, getHospitalLocations);
router.get('/nearby', authMiddleware, getNearbyHospitals);
router.get('/ayushman', authMiddleware, getAyushmanHospitals);
router.get('/specialty/:specialty', authMiddleware, filterBySpecialty);
router.get('/:id', authMiddleware, getHospitalDetails);

export default router;
