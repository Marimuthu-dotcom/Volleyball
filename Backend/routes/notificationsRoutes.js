import { Router } from 'express';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  listAnnouncements,
  createAnnouncement,
  updateAnnouncement,
} from '../controllers/notificationsController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/notifications', listNotifications);
router.patch('/notifications/:id/read', markNotificationRead);
router.post('/notifications/read-all', markAllNotificationsRead);

router.get('/announcements', listAnnouncements);
router.post('/announcements', requireAdmin, createAnnouncement);
router.put('/announcements/:id', requireAdmin, updateAnnouncement);

export default router;
