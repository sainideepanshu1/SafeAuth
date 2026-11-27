import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const VERIFICATION_CODE_TTL_MS = 10 * 60 * 1000;

let transporter;

export function isEmailConfigured() {
  return Boolean(
    env.smtp.host &&
      env.smtp.port &&
      env.smtp.user &&
      env.smtp.pass &&
      env.smtp.from
  );
}

export function hashVerificationCode(code) {
  return crypto
    .createHmac('sha256', env.jwtSecret)
    .update(String(code))
    .digest('hex');
}

export function createVerificationChallenge() {
  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = hashVerificationCode(code);
  const expiresAt = new Date(Date.now() + VERIFICATION_CODE_TTL_MS);
  return { code, codeHash, expiresAt };
}

export function verifyCodeMatch(submittedCode, storedHash) {
  if (
    typeof submittedCode !== 'string' ||
    !/^\d{6}$/.test(submittedCode) ||
    typeof storedHash !== 'string' ||
    !/^[a-f0-9]{64}$/i.test(storedHash)
  ) {
    return false;
  }

  const submittedHash = hashVerificationCode(submittedCode);
  const a = Buffer.from(submittedHash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  return crypto.timingSafeEqual(a, b);
}

export function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return transporter;
}

function escapeHtml(value) {
  const entities = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return String(value).replace(/[&<>"']/g, (char) => entities[char]);
}

function buildVerificationEmailContent({ name, code }) {
  const safeName = escapeHtml(name || 'User');
  const safeCode = escapeHtml(code);
  const subject = 'SafeAuth Email Verification Code';

  const text = `Hello ${name || 'User'},\n\nYour SafeAuth verification code is: ${code}\n\nThis code expires in 10 minutes. If you did not create an account, you can ignore this email.`;

  const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#0f172a;max-width:480px;margin:auto;padding:24px;"><h2>Verify your SafeAuth email</h2><p>Hello ${safeName},</p><p>Your 6-digit verification code is:</p><div style="font-size:32px;font-weight:700;letter-spacing:8px;color:#2563eb;padding:16px 0;">${safeCode}</div><p>This code expires in 10 minutes.</p><p style="color:#64748b;font-size:13px;">If you did not create an account, you can safely ignore this email.</p></div>`;

  return { subject, text, html };
}

export async function sendVerificationEmail({ to, name, code }) {
  if (!isEmailConfigured()) {
    throw new Error('SMTP email service is not configured.');
  }

  if (!to || typeof to !== 'string' || !/^\d{6}$/.test(String(code))) {
    throw new Error('Invalid recipient or verification code.');
  }

  const { subject, text, html } = buildVerificationEmailContent({ name, code });
  const from = env.smtp.from.includes('<')
    ? env.smtp.from
    : { name: 'SafeAuth', address: env.smtp.from };

  await getTransporter().sendMail({
    from,
    to,
    subject,
    text,
    html,
  });
}
