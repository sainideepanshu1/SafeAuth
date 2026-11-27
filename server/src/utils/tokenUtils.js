import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const COOKIE_NAME = 'safeauth_token';

function getCookieBaseOptions() {
  return {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
  };
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      userId: user._id.toString(),
      role: user.role,
      tokenVersion: user.tokenVersion,
      sessionId: user.activeSessionId,
    },
    env.jwtSecret,
    { expiresIn: '24h' }
  );
}

export function setAuthCookie(res, user) {
  const token = signAuthToken(user);
  res.cookie(COOKIE_NAME, token, {
    ...getCookieBaseOptions(),
    maxAge: 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, getCookieBaseOptions());
}

export function verifyAuthToken(token) {
  return jwt.verify(token, env.jwtSecret);
}
