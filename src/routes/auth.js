import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { register, login, logout, me, verifyEmail, resendCode } from '../controllers/authController.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', me);
router.post('/verify', requireAuth, verifyEmail);
router.post('/resend-verification', requireAuth, resendCode);

export default router;
