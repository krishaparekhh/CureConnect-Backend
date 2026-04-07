import express from 'express';
import {
  submitSymptoms,
  getSymptomHistory,
  getSymptomRecord,
  markSymptomResolved,
} from '../controllers/symptomController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

/**
 * Symptom Checker Routes
 */

// Protected routes
router.post('/submit', authMiddleware, submitSymptoms);
router.get('/history', authMiddleware, getSymptomHistory);
router.get('/:id', authMiddleware, getSymptomRecord);
router.put('/:id/resolve', authMiddleware, markSymptomResolved);

export default router;
