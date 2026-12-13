import { store } from '../services/store.js';
import { emitEvent } from '../config/socket.js';
import { isValidCoordinates } from '../utils/geo.js';
import { runExpiryCheckOnce } from '../services/expiryScheduler.js';

export async function getGroundSettings(req, res) {
  const active = await store.getActiveGround();
  const history = req.user.is_admin ? await store.listGroundHistory() : [];
  return res.json({
    success: true,
    message: 'Ground settings retrieved.',
    data: { active, history },
  });
}

export async function updateGroundSettings(req, res) {
  try {
    const { ground_name, address, latitude, longitude, permitted_radius_meters, max_accuracy_meters, reason } =
      req.body || {};

    const lat = Number(latitude);
    const lng = Number(longitude);
    const radius = Number(permitted_radius_meters || 50);
    const maxAcc = Number(max_accuracy_meters || 100);

    if (!ground_name || !isValidCoordinates(lat, lng)) {
      return res.status(400).json({
        success: false,
        message: 'Valid ground name, latitude, and longitude are required.',
      });
    }
    if (Number.isNaN(radius) || radius < 10 || radius > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Permitted radius must be between 10 and 2000 meters.',
      });
    }

    const previous = await store.getActiveGround();
    const saved = await store.saveGroundConfig({
      ground_name: String(ground_name).trim(),
      address: address ? String(address).trim() : '',
      latitude: lat,
      longitude: lng,
      permitted_radius_meters: radius,
      max_accuracy_meters: maxAcc,
      updated_by: req.user.id,
    });

    await store.createAuditLog({
      actor_id: req.user.id,
      actor_name: req.user.name,
      action:
        previous && Number(previous.permitted_radius_meters) !== radius
          ? 'GROUND_AND_RADIUS_UPDATED'
          : 'GROUND_LOCATION_UPDATED',
      entity_type: 'ground_configs',
      entity_id: String(saved.id),
      previous_value_json: previous
        ? {
            ground_name: previous.ground_name,
            latitude: Number(previous.latitude),
            longitude: Number(previous.longitude),
            permitted_radius_meters: Number(previous.permitted_radius_meters),
          }
        : null,
      new_value_json: {
        ground_name: saved.ground_name,
        latitude: Number(saved.latitude),
        longitude: Number(saved.longitude),
        permitted_radius_meters: Number(saved.permitted_radius_meters),
      },
      reason:
        reason ||
        'Updated active volleyball ground coordinates/radius. Historical attendance snapshots remain preserved.',
    });

    const notif = await store.createNotification({
      user_id: null,
      type: 'GROUND_UPDATED',
      title: 'Volleyball Ground Location Updated',
      message: `${saved.ground_name} is now active with a ${saved.permitted_radius_meters}m verification radius.`,
      metadata_json: { ground_id: saved.id },
    });
    emitEvent('ground:updated', saved);
    emitEvent('notification:new', notif);

    return res.json({
      success: true,
      message: 'Ground configuration saved. Historical attendance records retain their original snapshots.',
      data: saved,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update ground settings: ' + err.message });
  }
}

export async function getSystemSettings(req, res) {
  const settings = await store.getSystemSettings();
  const ground = await store.getActiveGround();
  return res.json({
    success: true,
    message: 'System settings retrieved.',
    data: { settings, ground, demoSeeded: store.isDemoSeeded() },
  });
}

export async function updateSystemSettings(req, res) {
  try {
    const {
      daily_expiry_time,
      expiry_policy,
      reminder_minutes_before,
      reminders_enabled,
      notifications_enabled,
      timezone,
      reason,
    } = req.body || {};

    if (daily_expiry_time && !/^\d{2}:\d{2}$/.test(daily_expiry_time)) {
      return res.status(400).json({
        success: false,
        message: 'Daily expiry time must follow HH:mm 24-hour format (e.g. 21:00).',
      });
    }

    const previous = await store.getSystemSettings();
    const updated = await store.updateSystemSettings({
      daily_expiry_time: daily_expiry_time || previous.daily_expiry_time,
      expiry_policy: expiry_policy || previous.expiry_policy,
      reminder_minutes_before:
        reminder_minutes_before !== undefined
          ? Number(reminder_minutes_before)
          : previous.reminder_minutes_before,
      reminders_enabled:
        reminders_enabled !== undefined ? Boolean(reminders_enabled) : Boolean(previous.reminders_enabled),
      notifications_enabled:
        notifications_enabled !== undefined
          ? Boolean(notifications_enabled)
          : Boolean(previous.notifications_enabled),
      timezone: timezone || previous.timezone,
      updated_by: req.user.id,
    });

    await store.createAuditLog({
      actor_id: req.user.id,
      actor_name: req.user.name,
      action: 'SYSTEM_SETTINGS_UPDATED',
      entity_type: 'system_settings',
      entity_id: String(updated.id),
      previous_value_json: {
        daily_expiry_time: previous.daily_expiry_time,
        expiry_policy: previous.expiry_policy,
        timezone: previous.timezone,
      },
      new_value_json: {
        daily_expiry_time: updated.daily_expiry_time,
        expiry_policy: updated.expiry_policy,
        timezone: updated.timezone,
      },
      reason:
        reason ||
        `Policy: ${updated.expiry_policy === 'APPLY_IMMEDIATELY' ? 'Applies to currently active sessions' : 'Applies to future sessions only'}`,
    });

    if (updated.expiry_policy === 'APPLY_IMMEDIATELY') {
      await runExpiryCheckOnce();
    }

    emitEvent('settings:updated', updated);
    return res.json({
      success: true,
      message: 'System settings updated successfully.',
      data: updated,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update system settings: ' + err.message });
  }
}

export async function triggerExpiryNow(req, res) {
  await runExpiryCheckOnce();
  return res.json({
    success: true,
    message: 'Attendance expiry check executed.',
  });
}

export async function clearDemoDataset(req, res) {
  const result = await store.clearDemoAttendanceData(req.user);
  emitEvent('dashboard:refresh', { reason: 'DEMO_CLEARED' });
  return res.json({
    success: true,
    message: 'Attendance sessions cleared. Empty database states are now active.',
    data: result,
  });
}

export async function restoreDemoDataset(req, res) {
  const result = await store.restoreDemoData(req.user);
  emitEvent('dashboard:refresh', { reason: 'DEMO_RESTORED' });
  return res.json({
    success: true,
    message: 'Sample historical club attendance dataset restored.',
    data: result,
  });
}

export async function listAuditLogs(req, res) {
  const logs = await store.listAuditLogs();
  return res.json({
    success: true,
    message: 'Audit logs retrieved.',
    data: logs,
  });
}
