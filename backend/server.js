import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import connectDB from './src/config/database.js';
import { errorHandler } from './src/middleware/auth.js';
import Admin from './src/models/Admin.js';
import Hospital from './src/models/Hospital.js';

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

// ONE-TIME SETUP ROUTE — remove after first use
app.get('/api/setup/create-admin', async (req, res) => {
  try {
    const existing = await Admin.findOne({ email: 'admin@cureconnect.com' });
    if (existing) {
      return res.json({ success: false, message: 'Admin already exists' });
    }
    const admin = await Admin.create({
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@cureconnect.com',
      phone: '9999999999',
      password: 'admin123',
      role: 'Super Admin',
      department: 'Management',
      permissions: {
        patientManagement: { view: true, enable: true, disable: true, delete: true },
        hospitalManagement: { view: true, add: true, edit: true, delete: true, verifyAyushman: true },
        appointmentManagement: { view: true, approve: true, reschedule: true, cancel: true },
        feedbackManagement: { view: true, flag: true, delete: true },
        notificationManagement: { view: true, send: true, sendSystemWide: true },
        systemMonitoring: { view: true, viewLogs: true },
      },
    });
    res.json({ success: true, message: 'Admin created successfully!', email: admin.email });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ONE-TIME SETUP ROUTE — seed hospitals
app.get('/api/setup/seed-hospitals', async (req, res) => {
  try {
    await Hospital.deleteMany({});

    const hospitalsData = [
      {
        name: 'Apollo Hospital Delhi',
        description: 'Leading multi-specialty hospital with advanced medical facilities',
        address: { street: '1A Mathura Road, Apollo Centre', city: 'New Delhi', state: 'Delhi', postalCode: '110076', country: 'India' },
        coordinates: { type: 'Point', coordinates: [77.2497, 28.5630] },
        phone: '011-71618090', email: 'contact@apollohospitals.com', website: 'https://www.apollohospitals.com',
        registrationNumber: 'APLL/2010/001', establishedYear: 1997, totalBeds: 450, icuBeds: 80,
        specialties: ['Cardiology', 'Neurology', 'Oncology', 'Surgery', 'Emergency', 'ICU', 'Pediatrics'],
        amenities: ['Parking', 'Cafeteria', 'WiFi', 'Accommodation', '24/7 Emergency', 'Ambulance Service', 'Pharmacy', 'Diagnostic Lab'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/DL/2019/00001',
        operatingHours: { is24x7: true }, averageRating: 4.8, totalReviews: 1245, isVerified: true, isActive: true,
      },
      {
        name: 'Max Hospital Delhi',
        description: 'Advanced tertiary care hospital with 24/7 emergency services',
        address: { street: 'IP Extension, Patparganj', city: 'New Delhi', state: 'Delhi', postalCode: '110092', country: 'India' },
        coordinates: { type: 'Point', coordinates: [77.3105, 28.5512] },
        phone: '011-47-777-777', email: 'contact@maxhealthcare.com', website: 'https://www.maxhealthcare.com',
        registrationNumber: 'MAX/2010/002', establishedYear: 2004, totalBeds: 350, icuBeds: 60,
        specialties: ['Cardiology', 'Orthopedics', 'Gynecology', 'Emergency', 'Surgery', 'ICU'],
        amenities: ['Parking', 'Cafeteria', 'WiFi', '24/7 Emergency', 'Ambulance Service', 'Pharmacy', 'Diagnostic Lab'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/DL/2019/00002',
        operatingHours: { is24x7: true }, averageRating: 4.7, totalReviews: 980, isVerified: true, isActive: true,
      },
      {
        name: 'Hinduja Hospital Mumbai',
        description: 'Premier tertiary care hospital with international standards',
        address: { street: 'Veer Savarkar Marg, Mahim', city: 'Mumbai', state: 'Maharashtra', postalCode: '400016', country: 'India' },
        coordinates: { type: 'Point', coordinates: [72.8301, 19.0380] },
        phone: '022-6710-7070', email: 'info@hindujahealthcare.com', website: 'https://www.hindujahealthcare.com',
        registrationNumber: 'HH/MH/2010/001', establishedYear: 2002, totalBeds: 480, icuBeds: 90,
        specialties: ['Cardiology', 'Neurology', 'Oncology', 'Surgery', 'Emergency', 'Pediatrics', 'ENT'],
        amenities: ['Parking', 'Cafeteria', 'Library', 'WiFi', 'Accommodation', '24/7 Emergency', 'Ambulance Service', 'Pharmacy', 'Diagnostic Lab'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/MH/2019/00001',
        operatingHours: { is24x7: true }, averageRating: 4.9, totalReviews: 1560, isVerified: true, isActive: true,
      },
      {
        name: 'Lilavati Hospital Mumbai',
        description: 'Multi-specialty hospital with advanced medical technology',
        address: { street: 'A-791, Bandra Reclamation, Bandra West', city: 'Mumbai', state: 'Maharashtra', postalCode: '400050', country: 'India' },
        coordinates: { type: 'Point', coordinates: [72.8254, 19.0596] },
        phone: '022-2430-6060', email: 'contact@lilavati.co.in', website: 'https://www.lilavati.co.in',
        registrationNumber: 'LIL/MH/2010/002', establishedYear: 1996, totalBeds: 520, icuBeds: 100,
        specialties: ['Cardiology', 'Gynecology', 'Orthopedics', 'Emergency', 'Surgery', 'ICU', 'Pediatrics'],
        amenities: ['Parking', 'Cafeteria', 'WiFi', 'Accommodation', '24/7 Emergency', 'Ambulance Service', 'Pharmacy', 'Diagnostic Lab'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/MH/2019/00002',
        operatingHours: { is24x7: true }, averageRating: 4.8, totalReviews: 1320, isVerified: true, isActive: true,
      },
      {
        name: 'Kokilaben Dhirubhai Ambani Hospital',
        description: 'Tertiary care multi-speciality hospital with advanced infrastructure',
        address: { street: 'KP Marg, Andheri West', city: 'Mumbai', state: 'Maharashtra', postalCode: '400053', country: 'India' },
        coordinates: { type: 'Point', coordinates: [72.8296, 19.1159] },
        phone: '022-3092-0000', email: 'info@kokilabenhospital.com', website: 'https://www.kokilabenhospital.com',
        registrationNumber: 'KOK/MH/2010/003', establishedYear: 2009, totalBeds: 750, icuBeds: 120,
        specialties: ['Cardiology', 'Neurology', 'Oncology', 'Surgery', 'Emergency', 'ICU', 'Pediatrics'],
        amenities: ['Parking', 'Cafeteria', 'WiFi', 'Accommodation', '24/7 Emergency', 'Ambulance Service', 'Pharmacy', 'Diagnostic Lab'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/MH/2019/00005',
        operatingHours: { is24x7: true }, averageRating: 4.6, totalReviews: 980, isVerified: true, isActive: true,
      },
      {
        name: 'Bombay Hospital & Medical Research Centre',
        description: 'Established multi-specialty hospital with strong clinical services',
        address: { street: '12, Mumbai Samachar Marg, Marine Lines', city: 'Mumbai', state: 'Maharashtra', postalCode: '400020', country: 'India' },
        coordinates: { type: 'Point', coordinates: [72.8236, 18.9458] },
        phone: '022-2202-4200', email: 'contact@bombayhospital.org', website: 'https://www.bombayhospital.org',
        registrationNumber: 'BOM/MH/2000/004', establishedYear: 1955, totalBeds: 750, icuBeds: 90,
        specialties: ['Cardiology', 'Oncology', 'Surgery', 'Emergency'],
        amenities: ['Parking', 'WiFi', '24/7 Emergency', 'Ambulance Service', 'Pharmacy'],
        isAyushmanVerified: false, operatingHours: { is24x7: true }, averageRating: 4.3, totalReviews: 640, isVerified: true, isActive: true,
      },
      {
        name: 'Asian Heart Institute',
        description: 'Specialised cardiac care and heart surgery centre',
        address: { street: 'Bandra Kurla Complex, Bandra East', city: 'Mumbai', state: 'Maharashtra', postalCode: '400051', country: 'India' },
        coordinates: { type: 'Point', coordinates: [72.8303, 19.0614] },
        phone: '022-2652-1212', email: 'info@asianheartinstitute.org', website: 'https://www.asianheartinstitute.org',
        registrationNumber: 'AHI/MH/2010/005', establishedYear: 2002, totalBeds: 300, icuBeds: 60,
        specialties: ['Cardiology', 'Surgery'],
        amenities: ['Parking', '24/7 Emergency', 'Pharmacy', 'Diagnostic Lab'],
        isAyushmanVerified: false, operatingHours: { is24x7: true }, averageRating: 4.7, totalReviews: 420, isVerified: true, isActive: true,
      },
      {
        name: 'Saifee Hospital',
        description: 'Multi-speciality hospital known for modern care and services',
        address: { street: 'MDH Marg, Charni Road', city: 'Mumbai', state: 'Maharashtra', postalCode: '400004', country: 'India' },
        coordinates: { type: 'Point', coordinates: [72.8214, 18.9546] },
        phone: '022-2262-6000', email: 'contact@saifeehospital.com', website: 'https://www.saifeehospital.com',
        registrationNumber: 'SAI/MH/2010/006', establishedYear: 1997, totalBeds: 250, icuBeds: 40,
        specialties: ['General Medicine', 'Neurology', 'Oncology', 'Surgery'],
        amenities: ['Parking', 'WiFi', 'Diagnostic Lab', 'Pharmacy'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/MH/2019/00006',
        operatingHours: { is24x7: true }, averageRating: 4.4, totalReviews: 520, isVerified: true, isActive: true,
      },
      {
        name: 'Jaslok Hospital & Research Centre',
        description: 'Tertiary care hospital with strong clinical departments',
        address: { street: '15, Dr RN Cooper Rd, Near Rani Baug', city: 'Mumbai', state: 'Maharashtra', postalCode: '400026', country: 'India' },
        coordinates: { type: 'Point', coordinates: [72.8090, 18.9871] },
        phone: '022-6665-3434', email: 'info@jaslokhospital.com', website: 'https://www.jaslokhospital.com',
        registrationNumber: 'JAS/MH/2010/007', establishedYear: 1973, totalBeds: 350, icuBeds: 60,
        specialties: ['Oncology', 'Surgery', 'Neurology', 'Cardiology'],
        amenities: ['Parking', 'Cafeteria', 'WiFi', '24/7 Emergency', 'Pharmacy'],
        isAyushmanVerified: false, operatingHours: { is24x7: true }, averageRating: 4.4, totalReviews: 480, isVerified: true, isActive: true,
      },
      {
        name: 'Breach Candy Hospital',
        description: 'Private multi-speciality hospital in South Mumbai',
        address: { street: '60, Bhulabhai Desai Rd, Breach Candy', city: 'Mumbai', state: 'Maharashtra', postalCode: '400026', country: 'India' },
        coordinates: { type: 'Point', coordinates: [72.8056, 18.9957] },
        phone: '022-2360-1500', email: 'contact@breachcandyhospital.com', website: 'https://www.breachcandyhospital.org',
        registrationNumber: 'BRE/MH/2010/008', establishedYear: 1950, totalBeds: 220, icuBeds: 40,
        specialties: ['Surgery', 'Gynecology', 'Cardiology', 'Orthopedics'],
        amenities: ['Parking', 'WiFi', '24/7 Emergency', 'Pharmacy'],
        isAyushmanVerified: false, operatingHours: { is24x7: true }, averageRating: 4.5, totalReviews: 360, isVerified: true, isActive: true,
      },
      {
        name: 'Tata Memorial Hospital',
        description: 'Comprehensive cancer treatment and research center',
        address: { street: 'Dr. E Borges Rd, Parel', city: 'Mumbai', state: 'Maharashtra', postalCode: '400012', country: 'India' },
        coordinates: { type: 'Point', coordinates: [72.8335, 19.0023] },
        phone: '022-2417-7000', email: 'info@tmc.gov.in', website: 'https://www.tatamemorialcentre.com',
        registrationNumber: 'TAT/MH/2010/009', establishedYear: 1941, totalBeds: 700, icuBeds: 120,
        specialties: ['Oncology'],
        amenities: ['Parking', 'Pharmacy', 'Diagnostic Lab', '24/7 Emergency'],
        isAyushmanVerified: false, operatingHours: { is24x7: true }, averageRating: 4.7, totalReviews: 2200, isVerified: true, isActive: true,
      },
      {
        name: 'KEM Hospital',
        description: 'Major teaching and tertiary care hospital',
        address: { street: 'Acharya Donde Marg, Parel', city: 'Mumbai', state: 'Maharashtra', postalCode: '400012', country: 'India' },
        coordinates: { type: 'Point', coordinates: [72.8339, 19.0006] },
        phone: '022-2413-8000', email: 'info@kemhospital.org', website: 'https://www.kem.edu',
        registrationNumber: 'KEM/MH/2010/010', establishedYear: 1926, totalBeds: 1200, icuBeds: 200,
        specialties: ['General Medicine', 'Surgery', 'Pediatrics', 'ICU'],
        amenities: ['Parking', 'Cafeteria', 'WiFi', 'Diagnostic Lab', 'Ambulance Service'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/MH/2019/00007',
        operatingHours: { is24x7: true }, averageRating: 4.6, totalReviews: 1700, isVerified: true, isActive: true,
      },
      {
        name: 'Jupiter Hospital Thane',
        description: 'Multi-speciality hospital serving Thane and neighbouring areas',
        address: { street: 'Kasar Vadavali, Ghodbunder Road', city: 'Thane', state: 'Maharashtra', postalCode: '400615', country: 'India' },
        coordinates: { type: 'Point', coordinates: [72.9909, 19.2410] },
        phone: '025-4000-0000', email: 'info@jupiterhospital.com', website: 'https://www.jupiterhospital.com',
        registrationNumber: 'JUP/TH/2010/011', establishedYear: 2005, totalBeds: 300, icuBeds: 50,
        specialties: ['General Medicine', 'Emergency', 'Surgery', 'Orthopedics'],
        amenities: ['Parking', '24/7 Emergency', 'Pharmacy', 'Diagnostic Lab'],
        isAyushmanVerified: false, operatingHours: { is24x7: true }, averageRating: 4.2, totalReviews: 410, isVerified: true, isActive: true,
      },
      {
        name: 'Fortis Hospital Mulund',
        description: 'Advanced tertiary care hospital at Mulund',
        address: { street: 'LBS Marg, Mulund West', city: 'Mumbai', state: 'Maharashtra', postalCode: '400080', country: 'India' },
        coordinates: { type: 'Point', coordinates: [72.9721, 19.1555] },
        phone: '022-2163-3333', email: 'contact@fortismulund.com', website: 'https://www.fortishospitals.com',
        registrationNumber: 'FOR/MH/2010/012', establishedYear: 2004, totalBeds: 350, icuBeds: 70,
        specialties: ['Cardiology', 'Surgery', 'Orthopedics', 'Emergency'],
        amenities: ['Parking', 'WiFi', '24/7 Emergency', 'Pharmacy'],
        isAyushmanVerified: false, operatingHours: { is24x7: true }, averageRating: 4.3, totalReviews: 520, isVerified: true, isActive: true,
      },
      {
        name: 'Nanavati Super Speciality Hospital',
        description: 'Large multi-speciality hospital with modern facilities',
        address: { street: 'S.V. Road, Vile Parle', city: 'Mumbai', state: 'Maharashtra', postalCode: '400056', country: 'India' },
        coordinates: { type: 'Point', coordinates: [72.8286, 19.0797] },
        phone: '022-6829-0000', email: 'contact@nanavatihospital.org', website: 'https://www.nanavatihospital.org',
        registrationNumber: 'NAN/MH/2010/011', establishedYear: 1950, totalBeds: 300, icuBeds: 60,
        specialties: ['Cardiology', 'Neurology', 'Surgery'],
        amenities: ['Parking', 'Cafeteria', 'WiFi', 'Pharmacy', 'Diagnostic Lab'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/MH/2019/00007',
        operatingHours: { is24x7: true }, averageRating: 4.3, totalReviews: 640, isVerified: true, isActive: true,
      },
      {
        name: 'Apollo Hospital Bangalore',
        description: 'Premium healthcare facility with world-class infrastructure',
        address: { street: '154/11, Opposite MG Road Metro Station', city: 'Bangalore', state: 'Karnataka', postalCode: '560001', country: 'India' },
        coordinates: { type: 'Point', coordinates: [77.6033, 12.9716] },
        phone: '080-4210-4444', email: 'bangalore@apollohospitals.com', website: 'https://www.apollohospitals.com/bangalore',
        registrationNumber: 'APLL/KA/2010/001', establishedYear: 2000, totalBeds: 400, icuBeds: 70,
        specialties: ['Cardiology', 'Neurology', 'Oncology', 'Surgery', 'Emergency', 'ICU', 'Orthopedics'],
        amenities: ['Parking', 'WiFi', '24/7 Emergency', 'Ambulance Service', 'Pharmacy', 'Diagnostic Lab'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/KA/2019/00001',
        operatingHours: { is24x7: true }, averageRating: 4.7, totalReviews: 1100, isVerified: true, isActive: true,
      },
      {
        name: 'Apollo Hospital Chennai',
        description: 'Leading teaching hospital with cutting-edge facilities',
        address: { street: '21, Greams Road, Off St. Thomas Mount', city: 'Chennai', state: 'Tamil Nadu', postalCode: '600006', country: 'India' },
        coordinates: { type: 'Point', coordinates: [80.2086, 13.0344] },
        phone: '044-2829-1000', email: 'chennai@apollohospitals.com', website: 'https://www.apollohospitals.com/chennai',
        registrationNumber: 'APLL/TN/2010/001', establishedYear: 1994, totalBeds: 650, icuBeds: 120,
        specialties: ['Cardiology', 'Neurology', 'Oncology', 'Surgery', 'Emergency', 'ICU', 'Pediatrics', 'Gynecology'],
        amenities: ['Parking', 'Cafeteria', 'WiFi', '24/7 Emergency', 'Ambulance Service', 'Pharmacy', 'Diagnostic Lab', 'Library'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/TN/2019/00001',
        operatingHours: { is24x7: true }, averageRating: 4.9, totalReviews: 1780, isVerified: true, isActive: true,
      },
      {
        name: 'Apollo Gleneagles Hospital Kolkata',
        description: 'Multi-specialty hospital with state-of-the-art medical technology',
        address: { street: '58, Canal South Road, Bhowanipore', city: 'Kolkata', state: 'West Bengal', postalCode: '700015', country: 'India' },
        coordinates: { type: 'Point', coordinates: [88.3607, 22.5262] },
        phone: '033-3088-8888', email: 'kolkata@apollohospitals.com', website: 'https://www.apollohospitals.com/kolkata',
        registrationNumber: 'APLL/WB/2010/001', establishedYear: 2003, totalBeds: 380, icuBeds: 65,
        specialties: ['Cardiology', 'Neurology', 'Oncology', 'Surgery', 'Emergency', 'ICU'],
        amenities: ['Parking', 'WiFi', '24/7 Emergency', 'Ambulance Service', 'Pharmacy', 'Diagnostic Lab'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/WB/2019/00001',
        operatingHours: { is24x7: true }, averageRating: 4.6, totalReviews: 890, isVerified: true, isActive: true,
      },
      {
        name: 'Apollo Hospital Hyderabad',
        description: 'Advanced medical facility with comprehensive healthcare services',
        address: { street: 'Plot No 4-4-798, Panthangi, Raidurg', city: 'Hyderabad', state: 'Telangana', postalCode: '500081', country: 'India' },
        coordinates: { type: 'Point', coordinates: [78.3740, 17.3850] },
        phone: '040-2360-1000', email: 'hyderabad@apollohospitals.com', website: 'https://www.apollohospitals.com/hyderabad',
        registrationNumber: 'APLL/TG/2010/001', establishedYear: 2001, totalBeds: 420, icuBeds: 75,
        specialties: ['Cardiology', 'Neurology', 'Oncology', 'Surgery', 'Emergency', 'ICU', 'Orthopedics'],
        amenities: ['Parking', 'Cafeteria', 'WiFi', '24/7 Emergency', 'Ambulance Service', 'Pharmacy', 'Diagnostic Lab'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/TG/2019/00001',
        operatingHours: { is24x7: true }, averageRating: 4.8, totalReviews: 1050, isVerified: true, isActive: true,
      },
      {
        name: 'Ruby Hall Clinic Pune',
        description: 'Leading healthcare center with specialized medical departments',
        address: { street: 'Sassoon Street, Pune', city: 'Pune', state: 'Maharashtra', postalCode: '411001', country: 'India' },
        coordinates: { type: 'Point', coordinates: [73.8580, 18.5204] },
        phone: '020-6630-0000', email: 'contact@rubyhallclinic.com', website: 'https://www.rubyhallclinic.com',
        registrationNumber: 'RHC/MH/2010/001', establishedYear: 1998, totalBeds: 280, icuBeds: 50,
        specialties: ['Cardiology', 'Gynecology', 'Orthopedics', 'Emergency', 'Surgery', 'Pediatrics'],
        amenities: ['Parking', 'WiFi', '24/7 Emergency', 'Ambulance Service', 'Pharmacy', 'Diagnostic Lab'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/MH/2019/00003',
        operatingHours: { is24x7: true }, averageRating: 4.7, totalReviews: 760, isVerified: true, isActive: true,
      },
      {
        name: 'Apollo Hospital Ahmedabad',
        description: 'Modern hospital equipped with latest medical technology',
        address: { street: 'Bhat, Ahmedabad', city: 'Ahmedabad', state: 'Gujarat', postalCode: '380054', country: 'India' },
        coordinates: { type: 'Point', coordinates: [72.5891, 23.2032] },
        phone: '079-2573-3333', email: 'ahmedabad@apollohospitals.com', website: 'https://www.apollohospitals.com/ahmedabad',
        registrationNumber: 'APLL/GJ/2010/001', establishedYear: 2005, totalBeds: 320, icuBeds: 55,
        specialties: ['Cardiology', 'Neurology', 'Surgery', 'Emergency', 'ICU', 'Orthopedics'],
        amenities: ['Parking', 'WiFi', '24/7 Emergency', 'Ambulance Service', 'Pharmacy', 'Diagnostic Lab'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/GJ/2019/00001',
        operatingHours: { is24x7: true }, averageRating: 4.6, totalReviews: 620, isVerified: true, isActive: true,
      },
      {
        name: 'Aster MIMS Kochi',
        description: 'Advanced healthcare facility in South India',
        address: { street: 'Palarivattom, Kochi', city: 'Kochi', state: 'Kerala', postalCode: '682016', country: 'India' },
        coordinates: { type: 'Point', coordinates: [76.3411, 9.9693] },
        phone: '0484-4040-000', email: 'kochi@astermims.com', website: 'https://www.astermims.in',
        registrationNumber: 'ASTER/KL/2010/001', establishedYear: 2007, totalBeds: 360, icuBeds: 60,
        specialties: ['Cardiology', 'Neurology', 'Oncology', 'Surgery', 'Emergency', 'ICU'],
        amenities: ['Parking', 'Cafeteria', 'WiFi', '24/7 Emergency', 'Ambulance Service', 'Pharmacy', 'Diagnostic Lab'],
        isAyushmanVerified: true, ayushmanCertificateNumber: 'AB/KL/2019/00001',
        operatingHours: { is24x7: true }, averageRating: 4.7, totalReviews: 850, isVerified: true, isActive: true,
      },
    ];

    const hospitals = await Hospital.insertMany(hospitalsData);
    res.json({ success: true, message: `${hospitals.length} hospitals seeded successfully!` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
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

  socket.on('join', (userId) => {
    socket.join(`patient-${userId}`);
    console.log(`User ${userId} joined room: patient-${userId}`);
  });

  socket.on('join-admin', () => {
    socket.join('admins');
    console.log(`Admin joined admins room: ${socket.id}`);
  });

  socket.on('appointment-reminder', (data) => {
    io.to(`patient-${data.patientId}`).emit('notification', {
      type: 'AppointmentReminder',
      title: 'Appointment Reminder',
      message: `Reminder: Your appointment with ${data.doctorName} at ${data.hospitalName} is scheduled for ${data.appointmentDate}`,
      timestamp: new Date(),
    });
  });

  socket.on('health-alert', (data) => {
    io.to(`patient-${data.patientId}`).emit('notification', {
      type: 'HealthAlert',
      title: 'Health Alert',
      message: data.message,
      severity: data.severity,
      timestamp: new Date(),
    });
  });

  socket.on('prescription-update', (data) => {
    io.to(`patient-${data.patientId}`).emit('notification', {
      type: 'Prescription',
      title: 'New Prescription Available',
      message: `You have a new prescription from ${data.doctorName}`,
      timestamp: new Date(),
    });
  });

  socket.on('lab-result', (data) => {
    io.to(`patient-${data.patientId}`).emit('notification', {
      type: 'LabResult',
      title: 'Lab Results Available',
      message: `Your lab results are ready. Please check your profile.`,
      timestamp: new Date(),
    });
  });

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