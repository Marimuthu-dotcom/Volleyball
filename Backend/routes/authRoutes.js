import { Router } from 'express';
import {
  login,
  getMe,
  validateInvitation,
  registerViaInvite,
  forgotPassword,
  resetPassword,
  updateProfile,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/login', login);
router.get('/me', authenticate, getMe);
router.put('/profile', authenticate, updateProfile);
router.get('/invite/:token', validateInvitation);
router.post('/register-invite', registerViaInvite);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

export default router;
