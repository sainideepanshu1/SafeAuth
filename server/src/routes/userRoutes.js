import express from 'express';
import { getProfile, getActivity } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/profile', getProfile);
router.get('/activity', getActivity);

export default router;
