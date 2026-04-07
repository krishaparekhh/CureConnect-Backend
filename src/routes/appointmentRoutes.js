import express from 'express';
import {
  getAvailableAppointments,
  bookAppointment,
  getPatientAppointments,
  getAppointmentDetails,
  rescheduleAppointment,
  cancelAppointment,
  requestFollowUp,
  getPatientHistory,
  addAppointmentNote,
  updateMedications,
  getDoctorsList,
  getSpecialtiesList,
} from '../controllers/appointmentController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// Patient appointment routes
router.get('/', authMiddleware, getPatientAppointments);
router.get('/history', authMiddleware, getPatientHistory);
router.get('/specialties', authMiddleware, getSpecialtiesList);
router.get('/doctors', authMiddleware, getDoctorsList);
router.get('/:id', authMiddleware, getAppointmentDetails);
router.post('/book', authMiddleware, bookAppointment);
router.put('/:id/reschedule', authMiddleware, rescheduleAppointment);
router.put('/:id/cancel', authMiddleware, cancelAppointment);
router.put('/:id/follow-up', authMiddleware, requestFollowUp);
router.put('/:id/medications', authMiddleware, updateMedications);
router.post('/:id/note', authMiddleware, addAppointmentNote);

export default router;
