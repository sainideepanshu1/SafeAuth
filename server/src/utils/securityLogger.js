import { SecurityEvent } from '../models/SecurityEvent.js';

function extractRequestMeta(req) {
  const ipAddress = req.ip || req.socket?.remoteAddress || '';
  const userAgent = (req.get('user-agent') || '').slice(0, 500);
  return { ipAddress, userAgent };
}

export async function logSecurityEvent({ userId = null, event, email = '', req }) {
  try {
    const { ipAddress, userAgent } = extractRequestMeta(req);
    await SecurityEvent.create({
      userId,
      event,
      email: email ? String(email).trim().toLowerCase() : '',
      ipAddress,
      userAgent,
    });
  } catch (error) {
    console.error('Failed to record security event:', error.message);
  }
}
