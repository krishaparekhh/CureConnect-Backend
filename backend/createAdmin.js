import Admin from './src/models/Admin.js';
import mongoose from 'mongoose';

async function createAdmin() {
  try {
    await mongoose.connect('mongodb+srv://admin:password%4005@cureconnect.vbukxne.mongodb.net/cureconnect?retryWrites=true&w=majority');
    
    const admin = await Admin.create({
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@cureconnect.com',
      phone: '9999999999',
      password: 'admin123',
      role: 'Super Admin',
      department: 'Management',
      permissions: {
        patientManagement: {
          view: true,
          enable: true,
          disable: true,
          delete: true,
        },
        hospitalManagement: {
          view: true,
          add: true,
          edit: true,
          delete: true,
          verifyAyushman: true,
        },
        appointmentManagement: {
          view: true,
          approve: true,
          reschedule: true,
          cancel: true,
        },
        feedbackManagement: {
          view: true,
          flag: true,
          delete: true,
        },
        notificationManagement: {
          view: true,
          send: true,
          sendSystemWide: true,
        },
        systemMonitoring: {
          view: true,
          viewLogs: true,
        },
      },
    });
    
    console.log('✅ Admin created successfully!');
    console.log('Email:', admin.email);
    console.log('Role:', admin.role);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

createAdmin();
