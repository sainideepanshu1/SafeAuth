import express from 'express';
import {
  getDashboard,
  getUsers,
  updateUserStatus,
  getSecurityLogs,
} from '../controllers/adminController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, requireAdmin);

router.get('/dashboard', getDashboard);
router.get('/users', getUsers);
router.patch('/users/:id/status', updateUserStatus);
router.get('/security-logs', getSecurityLogs);

export default router;
