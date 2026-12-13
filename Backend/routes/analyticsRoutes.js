import { Router } from 'express';
import {
  getOverallAnalytics,
  getPlayerAnalytics,
  getMyInsights,
} from '../controllers/analyticsController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/overall', requireAdmin, getOverallAnalytics);
router.get('/player/:playerId', requireAdmin, getPlayerAnalytics);
router.get('/me', getPlayerAnalytics);
router.get('/insights', getMyInsights);

export default router;
