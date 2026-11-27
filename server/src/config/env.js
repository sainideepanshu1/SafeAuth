import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../../.env');

if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
} else {
  dotenv.config();
}

const requiredEnvVars = ['MONGODB_URI', 'JWT_SECRET', 'CLIENT_URL'];

for (const varName of requiredEnvVars) {
  if (!process.env[varName] || !process.env[varName].trim()) {
    if (!fs.existsSync(envPath)) {
      console.error(`Environment file not found at ${envPath}.`);
    }
    console.error(`Missing required environment variable: ${varName}`);
    process.exit(1);
  }
}

if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters long.');
  process.exit(1);
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI.trim(),
  jwtSecret: process.env.JWT_SECRET,
  clientUrl: process.env.CLIENT_URL.trim().replace(/\/+$/, ''),
  nodeEnv: process.env.NODE_ENV === 'production' ? 'production' : 'development',
  smtp: {
    host: process.env.SMTP_HOST?.trim() || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER?.trim() || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim() || '',
  },
};
