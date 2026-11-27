import { SecurityEvent, SECURITY_EVENTS } from '../models/SecurityEvent.js';
import { formatSafeUser } from '../utils/userFormatter.js';

export async function getProfile(req, res, next) {
  try {
    const userId = req.user._id;

    const [successfulLogins, failedLogins] = await Promise.all([
      SecurityEvent.countDocuments({ userId, event: SECURITY_EVENTS.LOGIN_SUCCESS }),
      SecurityEvent.countDocuments({ userId, event: SECURITY_EVENTS.LOGIN_FAILED }),
    ]);

    return res.status(200).json({
      success: true,
      profile: formatSafeUser(req.user),
      stats: {
        successfulLogins,
        failedLogins,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getActivity(req, res, next) {
  try {
    const userId = req.user._id;
    const requestedEvent = req.query.event ? String(req.query.event).trim() : '';
    const rawLimit = Number(req.query.limit) || 50;
    const limit = Math.min(Math.max(rawLimit, 1), 100);

    const filter = { userId };

    if (requestedEvent) {
      if (!Object.values(SECURITY_EVENTS).includes(requestedEvent)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid event filter.',
        });
      }
      filter.event = requestedEvent;
    }

    const [events, successfulLogins, failedLogins, passwordChanges, logouts] = await Promise.all([
      SecurityEvent.find(filter).sort({ createdAt: -1 }).limit(limit),
      SecurityEvent.countDocuments({ userId, event: SECURITY_EVENTS.LOGIN_SUCCESS }),
      SecurityEvent.countDocuments({ userId, event: SECURITY_EVENTS.LOGIN_FAILED }),
      SecurityEvent.countDocuments({ userId, event: SECURITY_EVENTS.PASSWORD_CHANGED }),
      SecurityEvent.countDocuments({ userId, event: SECURITY_EVENTS.LOGOUT }),
    ]);

    return res.status(200).json({
      success: true,
      events,
      summary: {
        successfulLogins,
        failedLogins,
        passwordChanges,
        logouts,
      },
    });
  } catch (error) {
    return next(error);
  }
}
