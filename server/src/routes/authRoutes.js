import express from 'express';
import {
  register,
  verifyEmail,
  resendVerification,
  login,
  logout,
  getMe,
  changePassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  loginLimiter,
  registerLimiter,
  verificationLimiter,
} from '../middleware/rateLimitMiddleware.js';

const router = express.Router();

router.post('/register', registerLimiter, register);
router.post('/verify-email', verificationLimiter, verifyEmail);
router.post('/resend-verification', verificationLimiter, resendVerification);
router.post('/login', loginLimiter, login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.post('/change-password', protect, changePassword);

export default router;
