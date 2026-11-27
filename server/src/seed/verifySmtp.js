import { env } from '../config/env.js';
import { isEmailConfigured, getTransporter } from '../utils/emailService.js';

async function verifySmtpConnection() {
  if (!isEmailConfigured()) {
    console.error(
      'SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and SMTP_FROM in server/.env.'
    );
    process.exit(1);
  }

  try {
    await getTransporter().verify();
    console.log(`SMTP connection verified (${env.smtp.host}:${env.smtp.port}).`);
  } catch (error) {
    console.error('SMTP verification failed:', error.message);
    process.exit(1);
  }
}

verifySmtpConnection();
