import express from 'express';
import { patientSignup, patientLogin, patientLogout, getCurrentPatient, updatePatientProfile } from '../controllers/authController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authentication Routes
 */

// Public Routes
router.post('/signup', patientSignup);
router.post('/login', patientLogin);

// Protected Routes
router.post('/logout', authMiddleware, patientLogout);
router.get('/profile', authMiddleware, getCurrentPatient);
router.put('/profile', authMiddleware, updatePatientProfile);

export default router;
