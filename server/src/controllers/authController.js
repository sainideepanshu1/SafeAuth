import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { SECURITY_EVENTS } from "../models/SecurityEvent.js";
import {
  registerSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  loginSchema,
  changePasswordSchema,
} from "../validators/authValidators.js";
import {
  COOKIE_NAME,
  setAuthCookie,
  clearAuthCookie,
  verifyAuthToken,
} from "../utils/tokenUtils.js";
import {
  isEmailConfigured,
  createVerificationChallenge,
  verifyCodeMatch,
  sendVerificationEmail,
} from "../utils/emailService.js";
import { logSecurityEvent } from "../utils/securityLogger.js";
import { formatSafeUser } from "../utils/userFormatter.js";

const BCRYPT_COST_FACTOR = 12;
const MAX_VERIFICATION_ATTEMPTS = 5;

export async function register(req, res, next) {
  try {
    const data = registerSchema.parse(req.body);

    if (!isEmailConfigured()) {
      return res.status(503).json({
        success: false,
        message: "Email verification service is not configured on the server.",
      });
    }

    const existingUser = await User.findOne({ email: data.email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(data.password, BCRYPT_COST_FACTOR);
    const { code, codeHash, expiresAt } = createVerificationChallenge();

    const newUser = await User.create({
      name: data.name,
      email: data.email,
      password: hashedPassword,
      role: "user",
      isActive: true,
      isEmailVerified: false,
      emailVerificationCodeHash: codeHash,
      emailVerificationExpiresAt: expiresAt,
      emailVerificationAttempts: 0,
    });

    try {
      await sendVerificationEmail({
        to: newUser.email,
        name: newUser.name,
        code,
      });
    } catch (error) {
      console.error("Failed to send verification email:", error.message);
      await User.deleteOne({ _id: newUser._id });
      return res.status(502).json({
        success: false,
        message:
          "Unable to send verification email. Please check server email settings.",
      });
    }

    return res.status(201).json({
      success: true,
      requiresVerification: true,
      email: newUser.email,
      message:
        "Registration successful. Please enter the 6-digit code sent to your email.",
      user: formatSafeUser(newUser),
    });
  } catch (error) {
    return next(error);
  }
}

export async function verifyEmail(req, res, next) {
  try {
    const data = verifyEmailSchema.parse(req.body);

    const user = await User.findOne({ email: data.email }).select(
      "+emailVerificationCodeHash +emailVerificationExpiresAt +emailVerificationAttempts",
    );

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification code.",
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        success: false,
        message: "Email is already verified. You can log in.",
      });
    }

    if (user.emailVerificationAttempts >= MAX_VERIFICATION_ATTEMPTS) {
      user.emailVerificationCodeHash = "";
      user.emailVerificationExpiresAt = null;
      await user.save();
      return res.status(429).json({
        success: false,
        message:
          "Too many invalid verification attempts. Please request a new code.",
      });
    }

    const isExpired =
      !user.emailVerificationCodeHash ||
      !user.emailVerificationExpiresAt ||
      user.emailVerificationExpiresAt.getTime() < Date.now();

    if (isExpired) {
      await logSecurityEvent({
        userId: user._id,
        event: SECURITY_EVENTS.EMAIL_VERIFICATION_FAILED,
        email: user.email,
        req,
      });
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification code.",
      });
    }

    const isCodeValid = verifyCodeMatch(
      data.code,
      user.emailVerificationCodeHash,
    );
    if (!isCodeValid) {
      user.emailVerificationAttempts += 1;
      await user.save();
      await logSecurityEvent({
        userId: user._id,
        event: SECURITY_EVENTS.EMAIL_VERIFICATION_FAILED,
        email: user.email,
        req,
      });
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification code.",
      });
    }

    user.isEmailVerified = true;
    user.emailVerificationCodeHash = "";
    user.emailVerificationExpiresAt = null;
    user.emailVerificationAttempts = 0;
    await user.save();

    await logSecurityEvent({
      userId: user._id,
      event: SECURITY_EVENTS.EMAIL_VERIFIED,
      email: user.email,
      req,
    });

    return res.status(200).json({
      success: true,
      message: "Email verified successfully. You can now log in.",
    });
  } catch (error) {
    return next(error);
  }
}

export async function resendVerification(req, res, next) {
  try {
    const data = resendVerificationSchema.parse(req.body);

    if (!isEmailConfigured()) {
      return res.status(503).json({
        success: false,
        message: "Email verification service is not configured on the server.",
      });
    }

    const genericMessage =
      "If an unverified account exists for this email, a new verification code has been sent.";

    const user = await User.findOne({ email: data.email });
    if (!user || user.isEmailVerified) {
      return res.status(200).json({
        success: true,
        message: genericMessage,
      });
    }

    const { code, codeHash, expiresAt } = createVerificationChallenge();
    user.emailVerificationCodeHash = codeHash;
    user.emailVerificationExpiresAt = expiresAt;
    user.emailVerificationAttempts = 0;
    await user.save();

    try {
      await sendVerificationEmail({
        to: user.email,
        name: user.name,
        code,
      });
    } catch {
      return res.status(502).json({
        success: false,
        message:
          "Unable to send verification email. Please check server email settings.",
      });
    }

    return res.status(200).json({
      success: true,
      message: genericMessage,
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const data = loginSchema.parse(req.body);

    const user = await User.findOne({ email: data.email }).select("+password");

    if (!user) {
      await logSecurityEvent({
        userId: null,
        event: SECURITY_EVENTS.LOGIN_FAILED,
        email: data.email,
        req,
      });
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isPasswordValid = await bcrypt.compare(data.password, user.password);

    if (!isPasswordValid) {
      await logSecurityEvent({
        userId: user._id,
        event: SECURITY_EVENTS.LOGIN_FAILED,
        email: user.email,
        req,
      });
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!user.isActive) {
      await logSecurityEvent({
        userId: user._id,
        event: SECURITY_EVENTS.LOGIN_FAILED,
        email: user.email,
        req,
      });
      return res.status(403).json({
        success: false,
        message:
          "Your account is deactivated. Please contact an administrator.",
      });
    }

    if (!user.isEmailVerified) {
      await logSecurityEvent({
        userId: user._id,
        event: SECURITY_EVENTS.LOGIN_FAILED,
        email: user.email,
        req,
      });
      return res.status(403).json({
        success: false,
        requiresVerification: true,
        email: user.email,
        message: "Please verify your email address before logging in.",
      });
    }

    user.activeSessionId = crypto.randomUUID();
    await user.save();

    setAuthCookie(res, user);

    await logSecurityEvent({
      userId: user._id,
      event: SECURITY_EVENTS.LOGIN_SUCCESS,
      email: user.email,
      req,
    });

    return res.status(200).json({
      success: true,
      message: "Logged in successfully.",
      user: formatSafeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export async function logout(req, res) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (token) {
      const decoded = verifyAuthToken(token);
      const user = await User.findById(decoded.userId);
      if (
        user &&
        user.tokenVersion === decoded.tokenVersion &&
        decoded.sessionId &&
        user.activeSessionId === decoded.sessionId
      ) {
        user.activeSessionId = "";
        await user.save();
        await logSecurityEvent({
          userId: user._id,
          event: SECURITY_EVENTS.LOGOUT,
          email: user.email,
          req,
        });
      }
    }
  } catch {}

  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
}

export async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: formatSafeUser(req.user),
  });
}

export async function changePassword(req, res, next) {
  try {
    const data = changePasswordSchema.parse(req.body);

    const user = await User.findById(req.user._id).select("+password");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const isCurrentValid = await bcrypt.compare(
      data.currentPassword,
      user.password,
    );
    if (!isCurrentValid) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    user.password = await bcrypt.hash(data.newPassword, BCRYPT_COST_FACTOR);
    user.tokenVersion += 1;
    user.activeSessionId = crypto.randomUUID();
    await user.save();

    setAuthCookie(res, user);

    await logSecurityEvent({
      userId: user._id,
      event: SECURITY_EVENTS.PASSWORD_CHANGED,
      email: user.email,
      req,
    });

    return res.status(200).json({
      success: true,
      message: "Password changed successfully.",
    });
  } catch (error) {
    return next(error);
  }
}
