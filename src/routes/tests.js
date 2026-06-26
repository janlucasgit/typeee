import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  submitTest, getHistory, getFingerAnalysis,
} from '../controllers/testController.js';

const router = Router();

// Anyone can submit (anonymous tests allowed)
router.post('/', submitTest);

// History + analysis require login
router.get('/history', requireAuth, getHistory);
router.get('/analysis', requireAuth, getFingerAnalysis);

export default router;
