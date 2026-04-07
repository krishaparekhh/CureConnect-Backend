import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Database Configuration
 * Connects to MongoDB
 */
const connectDB = async () => {
  try {
    const uri =
      process.env.MONGODB_URI ||
      'mongodb://localhost:27017/cureconnect'; // local fallback for dev

    const db = await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log(`MongoDB Connected: ${db.connection.host}`);
    return db.connection;
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
