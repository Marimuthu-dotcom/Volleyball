import { store } from '../services/store.js';
import { emitEvent } from '../config/socket.js';

export async function listNotifications(req, res) {
  const items = await store.listNotificationsForUser(req.user);
  return res.json({
    success: true,
    message: 'Notifications retrieved.',
    data: items,
  });
}

export async function markNotificationRead(req, res) {
  await store.markNotificationRead(req.params.id, req.user);
  return res.json({
    success: true,
    message: 'Notification marked as read.',
  });
}

export async function markAllNotificationsRead(req, res) {
  await store.markAllNotificationsRead(req.user);
  return res.json({
    success: true,
    message: 'All notifications marked as read.',
  });
}

export async function listAnnouncements(req, res) {
  const activeOnly = !req.user.is_admin || req.query.activeOnly === 'true';
  const items = await store.listAnnouncements({ activeOnly });
  return res.json({
    success: true,
    message: 'Announcements retrieved.',
    data: items,
  });
}

export async function createAnnouncement(req, res) {
  try {
    const { title, message, category, scheduled_for } = req.body || {};
    if (!title || !message) {
      return res.status(400).json({ success: false, message: 'Title and message are required.' });
    }

    const item = await store.createAnnouncement({
      title: String(title).trim(),
      message: String(message).trim(),
      category: category || 'GENERAL',
      scheduled_for: scheduled_for ? String(scheduled_for).trim() : null,
      created_by: req.user.id,
    });

    await store.createAuditLog({
      actor_id: req.user.id,
      actor_name: req.user.name,
      action: 'ANNOUNCEMENT_CREATED',
      entity_type: 'announcements',
      entity_id: String(item.id),
      previous_value_json: null,
      new_value_json: { title: item.title, category: item.category },
      reason: 'Published group announcement',
    });

    const notif = await store.createNotification({
      user_id: null,
      type: 'ANNOUNCEMENT',
      title: `Announcement: ${item.title}`,
      message: item.message,
      metadata_json: { announcement_id: item.id, category: item.category },
    });

    emitEvent('announcement:created', item);
    emitEvent('notification:new', notif);

    return res.status(201).json({
      success: true,
      message: 'Group announcement published.',
      data: item,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to create announcement: ' + err.message });
  }
}

export async function updateAnnouncement(req, res) {
  try {
    const { id } = req.params;
    const { title, message, category, scheduled_for, is_active } = req.body || {};
    const updated = await store.updateAnnouncement(id, {
      title,
      message,
      category,
      scheduled_for,
      is_active,
      updated_by: req.user.id,
    });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }

    await store.createAuditLog({
      actor_id: req.user.id,
      actor_name: req.user.name,
      action: 'ANNOUNCEMENT_UPDATED',
      entity_type: 'announcements',
      entity_id: String(id),
      previous_value_json: null,
      new_value_json: { title: updated.title, is_active: Boolean(updated.is_active) },
      reason: 'Updated group announcement',
    });

    emitEvent('announcement:updated', updated);
    return res.json({
      success: true,
      message: 'Announcement updated.',
      data: updated,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update announcement: ' + err.message });
  }
}
