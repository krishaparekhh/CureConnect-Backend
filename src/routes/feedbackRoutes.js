import express from 'express';
import {
  submitFeedback,
  getPatientFeedback,
  getHospitalFeedback,
  updateFeedback,
  deleteFeedback,
} from '../controllers/feedbackController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

/**
 * Feedback Routes
 */

// Protected routes
router.post('/submit', authMiddleware, submitFeedback);
router.get('/my-feedback', authMiddleware, getPatientFeedback);
router.get('/hospital/:hospitalId', getHospitalFeedback); // Public
router.put('/update/:id', authMiddleware, updateFeedback);
router.delete('/delete/:id', authMiddleware, deleteFeedback);

export default router;
