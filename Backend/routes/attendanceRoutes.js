import { Router } from 'express';
import {
  markArrival,
  markDeparture,
  getMyAttendanceStatus,
  listAttendanceHistory,
  getAdminLiveDashboard,
  correctAttendanceSession,
} from '../controllers/attendanceController.js';
import { authenticate, requireAdmin, requireActivePlayer } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.post('/arrive', requireActivePlayer, markArrival);
router.post('/depart', requireActivePlayer, markDeparture);
router.get('/my-status', getMyAttendanceStatus);
router.get('/history', listAttendanceHistory);

router.get('/admin/live', requireAdmin, getAdminLiveDashboard);
router.patch('/:id/correct', requireAdmin, correctAttendanceSession);

export default router;
