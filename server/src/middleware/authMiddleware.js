import { User } from '../models/User.js';
import { COOKIE_NAME, clearAuthCookie, verifyAuthToken } from '../utils/tokenUtils.js';

export async function protect(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const decoded = verifyAuthToken(token);
    const user = await User.findById(decoded.userId);

    if (!user || user.tokenVersion !== decoded.tokenVersion) {
      clearAuthCookie(res);
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session.',
      });
    }

    if (!user.activeSessionId || !decoded.sessionId || decoded.sessionId !== user.activeSessionId) {
      clearAuthCookie(res);
      return res.status(401).json({
        success: false,
        code: 'SESSION_REPLACED',
        message: 'Your session ended because this account logged in on another device or logged out.',
      });
    }

    if (!user.isActive) {
      clearAuthCookie(res);
      return res.status(403).json({
        success: false,
        message: 'Your account is deactivated.',
      });
    }

    if (!user.isEmailVerified) {
      clearAuthCookie(res);
      return res.status(403).json({
        success: false,
        message: 'Please verify your email address.',
      });
    }

    req.user = user;
    return next();
  } catch {
    clearAuthCookie(res);
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session.',
    });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin privileges required.',
    });
  }

  return next();
}
