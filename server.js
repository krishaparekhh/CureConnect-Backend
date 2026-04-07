import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import connectDB from './src/config/database.js';
import { errorHandler } from './src/middleware/auth.js';

// Import routes
import authRoutes from './src/routes/authRoutes.js';
import dashboardRoutes from './src/routes/dashboardRoutes.js';
import symptomRoutes from './src/routes/symptomRoutes.js';
import hospitalRoutes from './src/routes/hospitalRoutes.js';
import healthTrackerRoutes from './src/routes/healthTrackerRoutes.js';
import feedbackRoutes from './src/routes/feedbackRoutes.js';
import treatmentRoutes from './src/routes/treatmentRoutes.js';
import notificationRoutes from './src/routes/notificationRoutes.js';
import appointmentRoutes from './src/routes/appointmentRoutes.js';
import adminRoutes from './src/routes/adminRoutes.js';

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();

// Create HTTP server with Socket.IO
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  })
);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'CureConnect Backend is running',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/symptoms', symptomRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/health-tracker', healthTrackerRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/treatments', treatmentRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

/**
 * Socket.IO Events for Real-Time Notifications
 */
io.on('connection', (socket) => {
  console.log(`\nClient connected: ${socket.id}`);

  // Join patient-specific room
  socket.on('join', (userId) => {
    socket.join(`patient-${userId}`);
    console.log(`User ${userId} joined room: patient-${userId}`);
  });

  // Join admin room for admin notifications
  socket.on('join-admin', () => {
    socket.join('admins');
    console.log(`Admin joined admins room: ${socket.id}`);
  });

  // Appointment reminder event
  socket.on('appointment-reminder', (data) => {
    io.to(`patient-${data.patientId}`).emit('notification', {
      type: 'AppointmentReminder',
      title: 'Appointment Reminder',
      message: `Reminder: Your appointment with ${data.doctorName} at ${data.hospitalName} is scheduled for ${data.appointmentDate}`,
      timestamp: new Date(),
    });
  });

  // Health alert event
  socket.on('health-alert', (data) => {
    io.to(`patient-${data.patientId}`).emit('notification', {
      type: 'HealthAlert',
      title: 'Health Alert',
      message: data.message,
      severity: data.severity,
      timestamp: new Date(),
    });
  });

  // Prescription update event
  socket.on('prescription-update', (data) => {
    io.to(`patient-${data.patientId}`).emit('notification', {
      type: 'Prescription',
      title: 'New Prescription Available',
      message: `You have a new prescription from ${data.doctorName}`,
      timestamp: new Date(),
    });
  });

  // Lab result event
  socket.on('lab-result', (data) => {
    io.to(`patient-${data.patientId}`).emit('notification', {
      type: 'LabResult',
      title: 'Lab Results Available',
      message: `Your lab results are ready. Please check your profile.`,
      timestamp: new Date(),
    });
  });

  // Disconnect event
  socket.on('disconnect', () => {
    console.log(`\nClient disconnected: ${socket.id}`);
  });
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
  });
});

const startServer = async () => {
  try {
    await connectDB();
    const PORT = process.env.PORT || 5000;
    httpServer.listen(PORT, () => {
      console.log(`\n╔═══════════════════════════════════╗`);
      console.log(`║   CureConnect Backend Server       ║`);
      console.log(`║   Server running on port ${PORT}   ║`);
      console.log(`║   Environment: ${process.env.NODE_ENV || 'development'}        ║`);
      console.log(`╚═══════════════════════════════════╝\n`);
    });
  } catch (error) {
    console.error('Failed to start server: ', error.message);
    process.exit(1);
  }
};

startServer();

export { io };
