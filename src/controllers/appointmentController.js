import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import Hospital from '../models/Hospital.js';
import { v4 as uuidv4 } from 'uuid';
import Notification from '../models/Notification.js';
import { io } from '../../server.js';

const normalizeTimeSlot = (rawTime) => {
  if (!rawTime || typeof rawTime !== 'string') return null;
  const value = rawTime.trim();

  const h24 = /^([01]?\d|2[0-3]):([0-5]\d)$/;
  const h24Match = value.match(h24);
  if (h24Match) {
    const h = h24Match[1].padStart(2, '0');
    return `${h}:${h24Match[2]}`;
  }

  const ampm = /^([1-9]|1[0-2]):([0-5]\d)\s*([AaPp][Mm])$/;
  const ampmMatch = value.match(ampm);
  if (ampmMatch) {
    let hour = parseInt(ampmMatch[1], 10);
    const minutes = ampmMatch[2];
    const modifier = ampmMatch[3].toUpperCase();
    if (modifier === 'PM' && hour !== 12) hour += 12;
    if (modifier === 'AM' && hour === 12) hour = 0;
    return `${hour.toString().padStart(2, '0')}:${minutes}`;
  }

  return null;
};

/**
 * Get Available Appointments
 */
export const getAvailableAppointments = async (req, res) => {
  try {
    const { hospitalId, specialty, date } = req.query;

    const filter = {};
    if (hospitalId && mongoose.Types.ObjectId.isValid(hospitalId)) {
      filter.hospitalId = hospitalId;
    }
    if (specialty) filter.specialty = specialty;
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      filter.appointmentDate = { $gte: startDate, $lt: endDate };
    }

    const appointments = await Appointment.find(filter).select('timeSlot appointmentDate specialty doctorName');

    // Build a daily schedule range and remove already booked slots.
    const generateSlots = (start, end, interval = 30) => {
      const [sh, sm] = start.split(':').map(Number);
      const [eh, em] = end.split(':').map(Number);
      const slots = [];
      let current = new Date(0, 0, 0, sh, sm, 0);
      const endTime = new Date(0, 0, 0, eh, em, 0);
      while (current <= endTime) {
        const hh = current.getHours().toString().padStart(2, '0');
        const mm = current.getMinutes().toString().padStart(2, '0');
        slots.push(`${hh}:${mm}`);
        current.setMinutes(current.getMinutes() + interval);
      }
      return slots;
    };

    const bookedSlots = new Set(
      appointments
        .map((a) => normalizeTimeSlot(a.timeSlot))
        .filter((slot) => slot)
    );

    const slotPool = generateSlots('08:00', '17:30', 30); // operational hours
    const availableSlots = slotPool.filter((slot) => !bookedSlots.has(slot));

    res.status(200).json({
      success: true,
      data: availableSlots,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching available appointments',
      error: error.message,
    });
  }
};

/**
 * Book Appointment
 */
export const bookAppointment = async (req, res) => {
  try {
    const { hospitalId, doctorName, specialty, appointmentDate, timeSlot, appointmentType, reason, isVirtual } = req.body;

    // Validation
    if (!hospitalId || !doctorName || !specialty || !appointmentDate || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided',
      });
    }

    const normalizedSlot = normalizeTimeSlot(timeSlot);
    if (!normalizedSlot) {
      return res.status(400).json({
        success: false,
        message: 'Invalid time slot format. Use HH:mm or h:mm AM/PM',
      });
    }

    // Resolve hospital by id; do not auto-create placeholders.
    let hospital = null;
    if (hospitalId && mongoose.Types.ObjectId.isValid(hospitalId)) {
      hospital = await Hospital.findById(hospitalId);
    }

    if (!hospital) {
      // invalid id or hospital doesn't exist
      return res.status(404).json({
        success: false,
        message: 'Hospital not found',
      });
    }

    // Check if selected timeslot is already booked at this hospital on the same day
    const appointmentDateStart = new Date(appointmentDate);
    appointmentDateStart.setHours(0, 0, 0, 0);
    const appointmentDateEnd = new Date(appointmentDateStart);
    appointmentDateEnd.setDate(appointmentDateEnd.getDate() + 1);

    const existingAppointment = await Appointment.findOne({
      hospitalId: hospital._id,
      timeSlot: normalizedSlot,
      appointmentDate: {
        $gte: appointmentDateStart,
        $lt: appointmentDateEnd,
      },
      status: { $ne: 'Cancelled' },
    });

    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        message: 'Selected time slot is already booked. Please choose another slot.',
      });
    }

    // Generate confirmation code
    const confirmationCode = `APT-${uuidv4().substring(0, 8).toUpperCase()}`;

    // Create appointment
    const appointment = new Appointment({
      patientId: req.userId,
      hospitalId: hospital._id, // use resolved or newly created hospital id
      doctorName,
      specialty,
      appointmentDate: new Date(appointmentDate),
      timeSlot: normalizedSlot,
      appointmentType: appointmentType || 'Consultation',
      reason,
      isVirtual: isVirtual || false,
      confirmationCode,
      status: 'Scheduled',
    });

    await appointment.save();

    // Create notification for admin about new appointment (also stored for patient)
    try {
      const created = await Notification.create({
        patientId: req.userId,
        type: 'AppointmentReminder',
        title: 'New Appointment Booked',
        message: `Appointment booked at ${hospital.name} on ${appointment.appointmentDate.toISOString()}`,
        priority: 'Medium',
        sentVia: ['InApp'],
        relatedEntity: { entityType: 'Appointment', entityId: appointment._id },
      });
      const notif = await Notification.findById(created._id).populate('patientId', 'firstName lastName email');
      io.to('admins').emit('admin-notification', notif);
    } catch (e) {
      console.error('Failed creating appointment notification:', e.message);
    }

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      appointment: {
        id: appointment._id,
        confirmationCode: appointment.confirmationCode,
        hospitalName: hospital.name,
        doctorName: appointment.doctorName,
        specialty: appointment.specialty,
        appointmentDate: appointment.appointmentDate,
        timeSlot: appointment.timeSlot,
        status: appointment.status,
      },
    });
  } catch (error) {
    console.error('Booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error booking appointment',
      error: error.message,
    });
  }
};

/**
 * Get Patient Appointments
 */
export const getAdminAppointments = async (req, res) => {
  try {
    const { status = 'all', page = 1, limit = 50, search = '' } = req.query;

    const filter = {};
    if (status && status !== 'all') {
      filter.status = status;
    }

    if (search) {
      filter.$or = [
        { specialty: { $regex: search, $options: 'i' } },
        { doctorName: { $regex: search, $options: 'i' } },
      ];
    }

    const appointments = await Appointment.find(filter)
      .populate('patientId', 'firstName lastName email')
      .populate('hospitalId', 'name')
      .sort({ appointmentDate: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit, 10));

    const total = await Appointment.countDocuments(filter);

    res.status(200).json({
      success: true,
      appointments,
      pagination: {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching admin appointments',
      error: error.message,
    });
  }
};

export const getPatientAppointments = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const filter = { patientId: req.userId };
    if (status) filter.status = status;

    const appointments = await Appointment.find(filter)
      .populate('hospitalId', 'name address phone')
      .sort({ appointmentDate: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Appointment.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: appointments,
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
      message: 'Error fetching appointments',
      error: error.message,
    });
  }
};

/**
 * Get Single Appointment
 */
export const getAppointmentDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const appointment = await Appointment.findOne({
      _id: id,
      patientId: req.userId,
    }).populate('hospitalId');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    res.status(200).json({
      success: true,
      data: appointment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching appointment details',
      error: error.message,
    });
  }
};

/**
 * Reschedule Appointment
 */
export const rescheduleAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { newDate, newTimeSlot } = req.body;

    if (!newDate || !newTimeSlot) {
      return res.status(400).json({
        success: false,
        message: 'New date and time slot are required',
      });
    }

    const normalizedNewTimeSlot = normalizeTimeSlot(newTimeSlot);
    if (!normalizedNewTimeSlot) {
      return res.status(400).json({
        success: false,
        message: 'Invalid time slot format. Use HH:mm or h:mm AM/PM',
      });
    }

    const appointment = await Appointment.findByIdAndUpdate(
      id,
      {
        appointmentDate: new Date(newDate),
        timeSlot: normalizedNewTimeSlot,
        status: 'Rescheduled',
      },
      { new: true }
    ).populate('hospitalId', 'name address');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Appointment rescheduled successfully',
      appointment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error rescheduling appointment',
      error: error.message,
    });
  }
};

/**
 * Cancel Appointment
 */
export const cancelAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { cancellationReason } = req.body;

    const appointment = await Appointment.findByIdAndUpdate(
      appointmentId,
      {
        status: 'Cancelled',
        cancellationReason,
        cancelledAt: new Date(),
        cancelledBy: 'Patient',
      },
      { new: true }
    ).populate('hospitalId', 'name');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully',
      appointment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error cancelling appointment',
      error: error.message,
    });
  }
};

export const approveAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const appointment = await Appointment.findByIdAndUpdate(
      appointmentId,
      { status: 'Confirmed' },
      { new: true }
    ).populate('patientId', 'firstName lastName email').populate('hospitalId', 'name');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Appointment approved successfully',
      appointment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error approving appointment',
      error: error.message,
    });
  }
};

export const markAppointmentCompleted = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const appointment = await Appointment.findByIdAndUpdate(
      appointmentId,
      { status: 'Completed' },
      { new: true }
    ).populate('patientId', 'firstName lastName email').populate('hospitalId', 'name');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Appointment marked as completed',
      appointment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error marking appointment completed',
      error: error.message,
    });
  }
};

/**
 * Patient requests a follow-up for an appointment
 */
export const requestFollowUp = async (req, res) => {
  try {
    const { id } = req.params;

    const appointment = await Appointment.findOne({
      _id: id,
      patientId: req.userId,
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (appointment.followUpRequested) {
      return res.status(400).json({
        success: false,
        message: 'Follow-up already requested for this appointment',
      });
    }

    appointment.followUpRequested = true;
    await appointment.save();

    res.status(200).json({
      success: true,
      message: 'Follow-up request submitted successfully',
      appointment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error requesting follow-up',
      error: error.message,
    });
  }
};

/**
 * Get past appointments (history) for patient
 */
export const getPatientHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;

    const filter = { patientId: req.userId };
    // by default return completed/cancelled/rescheduled
    if (status) {
      filter.status = status;
    } else {
      filter.status = { $in: ['Completed', 'Cancelled', 'Rescheduled'] };
    }

    const appointments = await Appointment.find(filter)
      .populate('hospitalId', 'name address phone')
      .sort({ appointmentDate: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Appointment.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: appointments,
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
      message: 'Error fetching appointment history',
      error: error.message,
    });
  }
};

/**
 * Add or update patient note on an appointment
 */
export const addAppointmentNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { note } = req.body;

    if (!note) {
      return res.status(400).json({
        success: false,
        message: 'Note content is required',
      });
    }

    const appointment = await Appointment.findOne({ _id: id, patientId: req.userId });
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    // push into array
    appointment.patientNotes = appointment.patientNotes || [];
    appointment.patientNotes.push({ text: note, date: new Date() });

    // also maintain backward compatibility with simple notes field
    appointment.notes = note;

    await appointment.save();
    await appointment.populate('hospitalId').execPopulate();

    res.status(200).json({
      success: true,
      message: 'Note saved successfully',
      appointment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error saving note',
      error: error.message,
    });
  }
};

/**
 * Update medication status/medicines list for an appointment
 */
export const updateMedications = async (req, res) => {
  try {
    const { id } = req.params;
    const { medications } = req.body;

    if (!Array.isArray(medications)) {
      return res.status(400).json({
        success: false,
        message: 'Medications array is required',
      });
    }

    const appointment = await Appointment.findOneAndUpdate(
      { _id: id, patientId: req.userId },
      { 'treatment.medications': medications },
      { new: true }
    ).populate('hospitalId');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Medications updated successfully',
      appointment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating medications',
      error: error.message,
    });
  }
};

/**
 * Utility endpoints for dropdowns in frontend
 */
export const getDoctorsList = async (req, res) => {
  try {
    let doctors = await Appointment.distinct('doctorName');
    // if there are no past appointments yet, provide a few common specialties
    if (!doctors || doctors.length === 0) {
      doctors = [
        'General Physician',
        'Cardiologist',
        'Neurologist',
        'Pediatrician',
        'Gynecologist',
      ];
    }
    res.status(200).json({ success: true, data: doctors });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching doctors list',
      error: error.message,
    });
  }
};

export const getSpecialtiesList = async (req, res) => {
  try {
    // gather distinct specialties from past appointments
    const apptSpecs = await Appointment.distinct('specialty');
    // also include specialties defined on hospitals so dropdown is always populated
    const hospSpecs = await Hospital.distinct('specialties');
    // Hospital.distinct returns array of arrays when the field is an array;
    // flatten and dedupe
    const allHospitalSpecs = Array.isArray(hospSpecs)
      ? hospSpecs.flat().filter(Boolean)
      : [];

    const combined = Array.from(new Set([...(apptSpecs || []), ...allHospitalSpecs])).sort();

    res.status(200).json({ success: true, data: combined });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching specialties',
      error: error.message,
    });
  }
};
