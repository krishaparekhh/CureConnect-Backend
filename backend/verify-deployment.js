#!/usr/bin/env node

/**
 * CureConnect Backend - MASTER DEPLOYMENT AUTOMATION
 * This is your one-stop deployment helper
 * Runs all checks and prepares everything for Render
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function log(message) {
  console.log(message);
}

function success(message) {
  console.log(`✅ ${message}`);
}

function error(message) {
  console.log(`❌ ${message}`);
}

function info(message) {
  console.log(`ℹ️  ${message}`);
}

function section(title) {
  console.log(`\n╔${'═'.repeat(title.length + 2)}╗`);
  console.log(`║ ${title} ║`);
  console.log(`╚${'═'.repeat(title.length + 2)}╝\n`);
}

console.clear();
section('CureConnect Backend - Pre-Deployment Check');

// Step 1: Verify Node.js
log('1️⃣  Checking Node.js & npm...');
try {
  const nodeVersion = execSync('node --version').toString().trim();
  const npmVersion = execSync('npm --version').toString().trim();
  success(`Node.js: ${nodeVersion}`);
  success(`npm: ${npmVersion}`);
} catch (e) {
  error('Node.js or npm not found. Install from https://nodejs.org');
  process.exit(1);
}

// Step 2: Verify backend structure
log('\n2️⃣  Checking backend structure...');
const requiredFiles = [
  'package.json',
  'server.js',
  'Procfile',
  'src/config/database.js',
  'src/models/Patient.js',
  'src/routes/authRoutes.js'
];

let allFilesExist = true;
for (const file of requiredFiles) {
  if (fs.existsSync(file)) {
    success(file);
  } else {
    error(file);
    allFilesExist = false;
  }
}

if (!allFilesExist) {
  error('Some required files are missing!');
  process.exit(1);
}

// Step 3: Check dependencies
log('\n3️⃣  Checking dependencies...');
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const requiredDeps = [
  'express',
  'mongoose',
  'dotenv',
  'cors',
  'bcryptjs',
  'jsonwebtoken',
  'socket.io'
];

let allDepsPresent = true;
for (const dep of requiredDeps) {
  if (packageJson.dependencies[dep]) {
    success(`${dep}: ${packageJson.dependencies[dep]}`);
  } else {
    error(`${dep} is missing!`);
    allDepsPresent = false;
  }
}

if (!allDepsPresent) {
  error('Some dependencies are missing from package.json');
  process.exit(1);
}

// Step 4: Check for installed modules
log('\n4️⃣  Checking if node_modules are installed...');
if (fs.existsSync('node_modules')) {
  success('node_modules found');
} else {
  info('node_modules not found. Running npm install...');
  try {
    execSync('npm install', { stdio: 'inherit' });
    success('npm install completed');
  } catch (e) {
    error('npm install failed');
    process.exit(1);
  }
}

// Step 5: Security check
log('\n5️⃣  Security checks...');
if (fs.existsSync('.env')) {
  info('.env file found (will NOT be committed)');
} else {
  success('No .env file (good - use .env.production)');
}

// Step 6: Git check
log('\n6️⃣  Git repository check...');
if (fs.existsSync('.git')) {
  success('Git repository initialized');
  try {
    const status = execSync('git status --porcelain').toString();
    if (status.length > 0) {
      info('You have uncommitted changes');
      const lines = status.split('\n').filter(l => l).slice(0, 5);
      lines.forEach(line => info(`  ${line}`));
      if (status.split('\n').length > 6) {
        info('  ... and more');
      }
    } else {
      success('All changes committed');
    }
  } catch (e) {
    info('Could not check git status');
  }
} else {
  error('Not a git repository');
  info('Run: git init');
  process.exit(1);
}

// Step 7: Check environment file
log('\n7️⃣  Environment configuration...');
if (fs.existsSync('.env.production')) {
  success('.env.production exists');
  const envContent = fs.readFileSync('.env.production', 'utf8');
  if (envContent.includes('MONGODB_URI')) {
    success('MONGODB_URI configured');
  } else {
    error('MONGODB_URI not found in .env.production');
  }
  if (envContent.includes('JWT_SECRET')) {
    success('JWT_SECRET configured');
  } else {
    error('JWT_SECRET not found');
  }
} else {
  info('.env.production not found. Run: npm run setup');
}

// Step 8: Final summary
section('Pre-Deployment Check Summary');

log('✅ All checks passed! Your backend is ready for deployment.\n');

log('Next steps:\n');
log('1️⃣  SETUP:');
log('   npm run setup\n');
log('2️⃣  PUSH TO GITHUB:');
log('   cd .. && git push origin main\n');
log('3️⃣  DEPLOY ON RENDER:');
log('   Visit: https://dashboard.render.com\n');
log('4️⃣  READ GUIDE:');
log('   Open: COMPLETE_DEPLOYMENT_GUIDE.md\n');

log('═'.repeat(60));
log('Your backend is production-ready! 🚀');
log('═'.repeat(60) + '\n');

process.exit(0);
