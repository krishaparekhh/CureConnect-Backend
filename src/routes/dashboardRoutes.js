import express from 'express';
import { getDashboardSummary, getHealthOverview } from '../controllers/dashboardController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

/**
 * Dashboard Routes
 */

// Protected routes
router.get('/summary', authMiddleware, getDashboardSummary);
router.get('/health-overview', authMiddleware, getHealthOverview);

export default router;
