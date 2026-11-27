import { User } from '../models/User.js';
import { SecurityEvent, SECURITY_EVENTS } from '../models/SecurityEvent.js';
import { updateUserStatusSchema } from '../validators/adminValidators.js';
import { logSecurityEvent } from '../utils/securityLogger.js';
import { formatSafeUser } from '../utils/userFormatter.js';

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function getDashboard(_req, res, next) {
  try {
    const [
      totalUsers,
      activeUsers,
      disabledUsers,
      totalLoginAttempts,
      successfulLogins,
      failedLogins,
      recentEvents,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: false }),
      SecurityEvent.countDocuments({
        event: { $in: [SECURITY_EVENTS.LOGIN_SUCCESS, SECURITY_EVENTS.LOGIN_FAILED] },
      }),
      SecurityEvent.countDocuments({ event: SECURITY_EVENTS.LOGIN_SUCCESS }),
      SecurityEvent.countDocuments({ event: SECURITY_EVENTS.LOGIN_FAILED }),
      SecurityEvent.find().sort({ createdAt: -1 }).limit(10),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        activeUsers,
        disabledUsers,
        totalLoginAttempts,
        successfulLogins,
        failedLogins,
      },
      recentEvents,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getUsers(req, res, next) {
  try {
    const search = req.query.search ? String(req.query.search).trim() : '';
    const filter = {};

    if (search) {
      const safePattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: safePattern }, { email: safePattern }];
    }

    const users = await User.find(filter)
      .select('name email role isActive createdAt updatedAt')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      users: users.map(formatSafeUser),
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateUserStatus(req, res, next) {
  try {
    const data = updateUserStatusSchema.parse(req.body);
    const targetUserId = req.params.id;

    if (targetUserId === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot modify your own account status.',
      });
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (targetUser.isActive === data.isActive) {
      return res.status(200).json({
        success: true,
        message: `Account is already ${data.isActive ? 'active' : 'deactivated'}.`,
        user: formatSafeUser(targetUser),
      });
    }

    targetUser.isActive = data.isActive;
    if (!data.isActive) {
      targetUser.activeSessionId = '';
    }
    await targetUser.save();

    await logSecurityEvent({
      userId: targetUser._id,
      event: data.isActive
        ? SECURITY_EVENTS.ACCOUNT_ACTIVATED
        : SECURITY_EVENTS.ACCOUNT_DEACTIVATED,
      email: targetUser.email,
      req,
    });

    return res.status(200).json({
      success: true,
      message: `Account ${data.isActive ? 'activated' : 'deactivated'} successfully.`,
      user: formatSafeUser(targetUser),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getSecurityLogs(req, res, next) {
  try {
    const eventFilter = req.query.event ? String(req.query.event).trim() : '';
    const dateFilter = req.query.date ? String(req.query.date).trim() : '';

    const query = {};

    if (eventFilter) {
      if (!Object.values(SECURITY_EVENTS).includes(eventFilter)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid event type filter.',
        });
      }
      query.event = eventFilter;
    }

    if (dateFilter) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateFilter)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid date filter.',
        });
      }
      const start = new Date(`${dateFilter}T00:00:00.000Z`);
      const end = new Date(`${dateFilter}T23:59:59.999Z`);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid date filter.',
        });
      }
      query.createdAt = { $gte: start, $lte: end };
    }

    const logs = await SecurityEvent.find(query).sort({ createdAt: -1 }).limit(200);

    return res.status(200).json({
      success: true,
      logs,
    });
  } catch (error) {
    return next(error);
  }
}
