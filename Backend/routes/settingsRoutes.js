import { Router } from 'express';
import {
  getGroundSettings,
  updateGroundSettings,
  getSystemSettings,
  updateSystemSettings,
  triggerExpiryNow,
  clearDemoDataset,
  restoreDemoDataset,
  listAuditLogs,
} from '../controllers/settingsController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/ground', getGroundSettings);
router.put('/ground', requireAdmin, updateGroundSettings);

router.get('/system', getSystemSettings);
router.put('/system', requireAdmin, updateSystemSettings);
router.post('/system/run-expiry', requireAdmin, triggerExpiryNow);
router.post('/system/clear-demo', requireAdmin, clearDemoDataset);
router.post('/system/restore-demo', requireAdmin, restoreDemoDataset);

router.get('/audit-logs', requireAdmin, listAuditLogs);

export default router;
