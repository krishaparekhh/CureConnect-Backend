import express from 'express';
import {
  addHealthRecord,
  getHealthRecords,
  getHealthStatistics,
  updateHealthRecord,
  deleteHealthRecord,
  getWeeklySummary,
} from '../controllers/healthTrackerController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

/**
 * Health Tracker Routes
 */

// Protected routes
router.post('/add', authMiddleware, addHealthRecord);
router.get('/records', authMiddleware, getHealthRecords);
router.get('/statistics', authMiddleware, getHealthStatistics);
// weekly summary for charts
router.get('/summary/weekly', authMiddleware, getWeeklySummary);
router.put('/update/:id', authMiddleware, updateHealthRecord);
router.delete('/delete/:id', authMiddleware, deleteHealthRecord);

export default router;
