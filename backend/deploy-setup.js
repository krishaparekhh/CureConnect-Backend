#!/usr/bin/env node

/**
 * CureConnect Backend - Deployment Setup
 * Generates .env.production with your MongoDB credentials
 */

import fs from 'fs';
import path from 'path';
import readline from 'readline';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function main() {
  try {
    console.clear();
    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║      CureConnect Backend - Deployment Setup Wizard              ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    // Step 1: Get MongoDB URI
    console.log('📦 Step 1: MongoDB Connection\n');
    console.log('Your MongoDB cluster exists! Getting connection details...\n');
    console.log('From MongoDB Atlas Dashboard:');
    console.log('1. Click "Clusters"');
    console.log('2. Click "Connect" on your cureconnect cluster');
    console.log('3. Select "Drivers"');
    console.log('4. Copy the connection string\n');

    const mongodbUri = await question('📥 Paste your MongoDB connection string: ');

    if (!mongodbUri.includes('mongodb+srv://')) {
      console.log('\n❌ Invalid MongoDB connection string!');
      rl.close();
      process.exit(1);
    }
    console.log('✅ MongoDB connection saved!\n');

    // Step 2: Get Frontend URL
    console.log('🌐 Step 2: Vercel Frontend URL\n');
    const defaultFrontend = 'https://your-frontend.vercel.app';
    const frontendUrl = await question(
      `Enter Vercel frontend URL (default: ${defaultFrontend}): `
    ) || defaultFrontend;
    console.log(`✅ Frontend URL: ${frontendUrl}\n`);

    // Step 3: Generate JWT Secret
    const jwtSecret = crypto.randomBytes(32).toString('hex');
    console.log('🔐 JWT Secret generated securely\n');

    // Step 4: Create .env.production
    const envContent = `# MongoDB Configuration
MONGODB_URI=${mongodbUri}

# Server Configuration
PORT=10000
NODE_ENV=production

# JWT Configuration
JWT_SECRET=${jwtSecret}
JWT_EXPIRE=7d

# Frontend URL (for CORS)
FRONTEND_URL=${frontendUrl}
`;

    const envPath = path.join(__dirname, '.env.production');
    fs.writeFileSync(envPath, envContent);
    console.log('✅ Created: .env.production\n');

    // Summary
    console.log('╔════════════════════════════════════════════════════════════════╗');
    console.log('║                 ✅ SETUP COMPLETE!                             ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    console.log('📋 What was created:');
    console.log('  ✅ .env.production with your credentials\n');

    console.log('🚀 NEXT STEPS:\n');
    console.log('1️⃣  Push to GitHub:');
    console.log('    $ git add .');
    console.log('    $ git commit -m "Deploy to Render"');
    console.log('    $ git push origin main\n');

    console.log('2️⃣  Deploy on Render:');
    console.log('    https://dashboard.render.com');
    console.log('    → New Web Service');
    console.log('    → Connect GitHub → Select repo');
    console.log('    → Build: npm install');
    console.log('    → Start: npm start\n');

    console.log('3️⃣  Add Environment Variables to Render:');
    console.log(`    NODE_ENV: production`);
    console.log(`    PORT: 10000`);
    console.log(`    MONGODB_URI: ${mongodbUri.substring(0, 50)}...`);
    console.log(`    JWT_SECRET: ${jwtSecret.substring(0, 20)}...`);
    console.log(`    JWT_EXPIRE: 7d`);
    console.log(`    FRONTEND_URL: ${frontendUrl}\n`);

    console.log('4️⃣  Click "Create Web Service" and wait 3 minutes\n');

    console.log('5️⃣  Test:');
    console.log('    https://your-backend.onrender.com/api/health\n');

    console.log('6️⃣  Initialize database (visit these once):');
    console.log('    /api/setup/create-admin');
    console.log('    /api/setup/seed-hospitals\n');

    console.log('═'.repeat(64));
    console.log('✨ Your backend will be LIVE in ~20 minutes!');
    console.log('═'.repeat(64) + '\n');

    rl.close();
  } catch (error) {
    console.error('❌ Error:', error.message);
    rl.close();
    process.exit(1);
  }
}

main();
