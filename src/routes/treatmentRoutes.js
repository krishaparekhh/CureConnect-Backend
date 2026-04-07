import express from 'express';
import {
  getTreatmentInformation,
  searchTreatment,
  getTreatmentById,
  getSimilarDiseases,
} from '../controllers/treatmentController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

/**
 * Treatment Information Routes
 */

// Public and protected routes
router.get('/', authMiddleware, getTreatmentInformation);
router.get('/search', authMiddleware, searchTreatment);
router.get('/similar', authMiddleware, getSimilarDiseases);
router.get('/:id', authMiddleware, getTreatmentById);

export default router;
