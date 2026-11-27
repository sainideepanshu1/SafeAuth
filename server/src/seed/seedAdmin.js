import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../../.env');

if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
} else {
  dotenv.config();
}

async function seedAdmin() {
  const mongodbUri = process.env.MONGODB_URI?.trim();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!mongodbUri || !adminEmail || !adminPassword) {
    if (!fs.existsSync(envPath)) {
      console.error(`Environment file not found at ${envPath}.`);
      console.error(
        'Create server/.env from server/.env.example and set MONGODB_URI, ADMIN_EMAIL, and ADMIN_PASSWORD.'
      );
    }
  }

  if (!mongodbUri) {
    console.error('Missing required environment variable: MONGODB_URI');
    process.exit(1);
  }

  if (!adminEmail) {
    console.error('Missing required environment variable: ADMIN_EMAIL');
    process.exit(1);
  }

  if (!adminPassword) {
    console.error('Missing required environment variable: ADMIN_PASSWORD');
    process.exit(1);
  }

  if (adminPassword.length < 12) {
    console.error('ADMIN_PASSWORD must be at least 12 characters long.');
    process.exit(1);
  }

  if (Buffer.byteLength(adminPassword, 'utf8') > 72) {
    console.error('ADMIN_PASSWORD must not exceed 72 bytes.');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongodbUri);

    const existingUser = await User.findOne({ email: adminEmail });
    if (existingUser) {
      if (!existingUser.isEmailVerified) {
        existingUser.isEmailVerified = true;
        await existingUser.save();
      }
      console.log(`Admin account already exists for ${adminEmail}`);
      await mongoose.disconnect();
      return;
    }

    const hashedPassword = await bcrypt.hash(adminPassword, 12);

    await User.create({
      name: 'System Administrator',
      email: adminEmail,
      password: hashedPassword,
      role: 'admin',
      isActive: true,
      isEmailVerified: true,
    });

    console.log(`Admin account created for ${adminEmail}`);
    await mongoose.disconnect();
  } catch (error) {
    console.error('Failed to seed admin account:', error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seedAdmin();
