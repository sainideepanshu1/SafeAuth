import { env } from '../config/env.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function checkAllowedOrigin(req, res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  const fetchSite = req.get('sec-fetch-site');
  if (fetchSite === 'cross-site') {
    return res.status(403).json({
      success: false,
      message: 'Cross-site state-changing requests are not allowed.',
    });
  }

  const origin = req.get('origin');
  if (origin) {
    if (origin !== env.clientUrl) {
      return res.status(403).json({
        success: false,
        message: 'Origin not allowed.',
      });
    }
    return next();
  }

  const referer = req.get('referer');
  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin;
      if (refererOrigin !== env.clientUrl) {
        return res.status(403).json({
          success: false,
          message: 'Referer origin not allowed.',
        });
      }
    } catch {
      return res.status(403).json({
        success: false,
        message: 'Invalid referer header.',
      });
    }
  }

  return next();
}
