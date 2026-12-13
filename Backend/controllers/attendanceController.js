import { store } from '../services/store.js';
import { emitEvent } from '../config/socket.js';
import { calculateDistanceMeters, isValidCoordinates } from '../utils/geo.js';
import { DEFAULT_TIMEZONE, getBusinessDate, diffMinutes } from '../utils/timezone.js';

export async function markArrival(req, res) {
  try {
    const user = req.user;
    const { latitude, longitude, accuracy } = req.body || {};
    const lat = Number(latitude);
    const lng = Number(longitude);
    const acc = accuracy !== undefined && accuracy !== null ? Number(accuracy) : 25;

    if (!isValidCoordinates(lat, lng)) {
      return res.status(400).json({
        success: false,
        message: 'Valid GPS latitude and longitude are required to verify arrival.',
      });
    }

    // Rule 7: Prevent simultaneous active sessions
    const active = await store.getActiveSessionForUser(user.id);
    if (active) {
      return res.status(409).json({
        success: false,
        message: 'An attendance session is already active. Please turn OFF your current session first.',
        data: { activeSession: active },
      });
    }

    const ground = await store.getActiveGround();
    if (!ground) {
      return res.status(503).json({
        success: false,
        message: 'Volleyball ground location has not been configured by an administrator.',
      });
    }

    const maxAccuracy = Number(ground.max_accuracy_meters || 100);
    if (Number.isNaN(acc) || acc > maxAccuracy) {
      const notif = await store.createNotification({
        user_id: user.id,
        type: 'GPS_FAILURE',
        title: 'Poor GPS Accuracy Detected',
        message: `GPS accuracy (${Math.round(acc)}m) exceeds permitted limit (${maxAccuracy}m). Move to an open area and retry.`,
        metadata_json: { accuracy: acc, maxAccuracy },
      });
      emitEvent('notification:new', notif, `user:${user.id}`);
      return res.status(422).json({
        success: false,
        code: 'POOR_GPS_ACCURACY',
        message: `GPS accuracy is too low (${Math.round(acc)}m). Required accuracy is within ${maxAccuracy}m.`,
        data: { accuracy: acc, maxAccuracy },
      });
    }

    const distanceMeters = calculateDistanceMeters(
      lat,
      lng,
      Number(ground.latitude),
      Number(ground.longitude)
    );
    const permittedRadius = Number(ground.permitted_radius_meters || 50);

    if (distanceMeters > permittedRadius) {
      const notif = await store.createNotification({
        user_id: user.id,
        type: 'LOCATION_MISMATCH',
        title: 'Arrival Blocked — Outside Ground Radius',
        message: `You are ${Math.round(distanceMeters)}m away from ${ground.ground_name}. Permitted radius is ${permittedRadius}m.`,
        metadata_json: { distanceMeters, permittedRadius, groundName: ground.ground_name },
      });
      emitEvent('notification:new', notif, `user:${user.id}`);
      emitEvent('notification:new', notif, 'admins');
      return res.status(422).json({
        success: false,
        code: 'OUTSIDE_RADIUS',
        message: `Location verification failed: you are ${Math.round(distanceMeters)}m from ${ground.ground_name} (permitted radius: ${permittedRadius}m).`,
        data: { distanceMeters, permittedRadius, ground },
      });
    }

    const settings = await store.getSystemSettings();
    const tz = settings.timezone || DEFAULT_TIMEZONE;
    const nowIso = new Date().toISOString();
    const businessDate = getBusinessDate(new Date(nowIso), tz);
    const existingCount = await store.countUserSessionsOnDate(user.id, businessDate);
    const sessionNumber = existingCount + 1;

    const session = await store.createAttendanceSession({
      user_id: user.id,
      business_date: businessDate,
      session_number: sessionNumber,
      arrival_time: nowIso,
      arrival_lat: lat,
      arrival_lng: lng,
      arrival_accuracy_meters: acc,
      arrival_distance_meters: distanceMeters,
      ground_config_id: ground.id,
      ground_name_snapshot: ground.ground_name,
      ground_lat_snapshot: Number(ground.latitude),
      ground_lng_snapshot: Number(ground.longitude),
      ground_radius_snapshot: permittedRadius,
    });

    const notif = await store.createNotification({
      user_id: user.id,
      type: 'ARRIVAL',
      title: 'Attendance Marked ON',
      message: `${user.name} arrived at ${ground.ground_name} (Session #${sessionNumber}, ${Math.round(distanceMeters)}m from center).`,
      metadata_json: { session_id: session.id, distanceMeters },
    });

    emitEvent('attendance:arrived', { session, player: { id: user.id, name: user.name } });
    emitEvent('dashboard:refresh', { reason: 'ARRIVAL', userId: user.id });
    emitEvent('notification:new', notif, `user:${user.id}`);
    emitEvent('notification:new', notif, 'admins');

    return res.status(201).json({
      success: true,
      message: `Arrival verified (${Math.round(distanceMeters)}m from ground). Session #${sessionNumber} is now active.`,
      data: { session, distanceMeters, permittedRadius },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to record arrival: ' + err.message });
  }
}

export async function markDeparture(req, res) {
  try {
    const user = req.user;
    const active = await store.getActiveSessionForUser(user.id);
    if (!active) {
      return res.status(404).json({
        success: false,
        message: 'No active attendance session found to close.',
      });
    }

    const departureIso = new Date().toISOString();
    const durationMinutes = diffMinutes(active.arrival_time, departureIso);
    const closed = await store.closeSessionManually(active.id, departureIso, durationMinutes);

    const notif = await store.createNotification({
      user_id: user.id,
      type: 'DEPARTURE',
      title: 'Attendance Marked OFF',
      message: `${user.name} completed Session #${active.session_number} (${durationMinutes} mins recorded).`,
      metadata_json: { session_id: closed.id, durationMinutes },
    });

    emitEvent('attendance:departed', { session: closed, player: { id: user.id, name: user.name } });
    emitEvent('dashboard:refresh', { reason: 'DEPARTURE', userId: user.id });
    emitEvent('notification:new', notif, `user:${user.id}`);
    emitEvent('notification:new', notif, 'admins');

    return res.json({
      success: true,
      message: `Departure recorded. Session #${active.session_number} closed (${durationMinutes} minutes).`,
      data: { session: closed },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to record departure: ' + err.message });
  }
}

export async function getMyAttendanceStatus(req, res) {
  try {
    const user = req.user;
    const settings = await store.getSystemSettings();
    const tz = settings.timezone || DEFAULT_TIMEZONE;
    const todayDate = getBusinessDate(new Date(), tz);
    const ground = await store.getActiveGround();

    const activeSession = await store.getActiveSessionForUser(user.id);
    const todaySessions = await store.listSessions({
      userId: user.id,
      startDate: todayDate,
      endDate: todayDate,
    });
    const recentSessions = (await store.listSessions({ userId: user.id })).slice(0, 15);

    const completedToday = todaySessions.filter((s) => s.status === 'COMPLETED');
    const totalMinutesToday = completedToday.reduce((sum, s) => sum + Number(s.duration_minutes || 0), 0);

    return res.json({
      success: true,
      message: 'Player attendance status retrieved.',
      data: {
        businessDate: todayDate,
        timezone: tz,
        isPresent: Boolean(activeSession),
        activeSession,
        todaySessions,
        completedSessionsToday: completedToday.length,
        autoExpiredSessionsToday: todaySessions.filter((s) => s.status === 'AUTO_EXPIRED').length,
        totalCompletedMinutesToday: totalMinutesToday,
        recentSessions,
        ground,
        settings,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load attendance status: ' + err.message });
  }
}

export async function listAttendanceHistory(req, res) {
  try {
    const { userId, startDate, endDate, status } = req.query;
    // Players can strictly view only their own attendance
    const targetUserId = req.user.is_admin && userId ? Number(userId) : req.user.is_admin && req.query.scope === 'all' ? null : req.user.id;

    const sessions = await store.listSessions({
      userId: targetUserId,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      status: status || undefined,
    });

    return res.json({
      success: true,
      message: 'Attendance history retrieved.',
      data: sessions,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve history: ' + err.message });
  }
}

export async function getAdminLiveDashboard(req, res) {
  try {
    const settings = await store.getSystemSettings();
    const tz = settings.timezone || DEFAULT_TIMEZONE;
    const todayDate = getBusinessDate(new Date(), tz);

    const players = await store.listUsers();
    const activePlayers = players.filter((p) => p.is_player && p.status === 'ACTIVE');
    const todaySessions = await store.listSessions({ startDate: todayDate, endDate: todayDate });
    const activeSessionsNow = await store.listAllActiveSessions();

    const presentUserIds = new Set(activeSessionsNow.map((s) => Number(s.user_id)));
    const completedToday = todaySessions.filter((s) => s.status === 'COMPLETED');
    const autoExpiredToday = todaySessions.filter((s) => s.status === 'AUTO_EXPIRED');

    const totalRecordedMinutesToday = completedToday.reduce(
      (sum, s) => sum + Number(s.duration_minutes || 0),
      0
    );

    const sortedArrivals = [...todaySessions].sort(
      (a, b) => new Date(a.arrival_time) - new Date(b.arrival_time)
    );
    const firstArrivalTime = sortedArrivals.length > 0 ? sortedArrivals[0].arrival_time : null;
    const latestArrivalTime =
      sortedArrivals.length > 0 ? sortedArrivals[sortedArrivals.length - 1].arrival_time : null;

    const playerRows = players
      .filter((p) => p.is_player)
      .map((p) => {
        const pToday = todaySessions.filter((s) => Number(s.user_id) === Number(p.id));
        const activeSess = activeSessionsNow.find((s) => Number(s.user_id) === Number(p.id)) || null;
        const latestSess = pToday[0] || null;
        let currentStatus = 'NOT_ARRIVED';
        if (p.status !== 'ACTIVE') currentStatus = 'INACTIVE';
        else if (activeSess) currentStatus = 'PRESENT';
        else if (latestSess?.status === 'AUTO_EXPIRED') currentStatus = 'AUTO_EXPIRED';
        else if (latestSess?.status === 'COMPLETED') currentStatus = 'COMPLETED';

        return {
          id: p.id,
          name: p.name,
          email: p.email,
          position: p.position,
          jersey_number: p.jersey_number,
          account_status: p.status,
          current_status: currentStatus,
          active_session: activeSess,
          arrival_time: activeSess?.arrival_time || latestSess?.arrival_time || null,
          sessions_today: pToday.length,
          last_activity: latestSess?.updated_at || p.updated_at,
          today_sessions: pToday,
        };
      });

    return res.json({
      success: true,
      message: 'Admin live monitoring data retrieved.',
      data: {
        businessDate: todayDate,
        timezone: tz,
        stats: {
          totalRegisteredPlayers: activePlayers.length,
          currentlyPresent: presentUserIds.size,
          notYetArrivedToday: Math.max(
            0,
            activePlayers.filter((p) => !todaySessions.some((s) => Number(s.user_id) === Number(p.id))).length
          ),
          completedSessionsToday: completedToday.length,
          autoExpiredSessionsToday: autoExpiredToday.length,
          totalSessionsToday: todaySessions.length,
          totalRecordedDurationMinutes: totalRecordedMinutesToday,
          firstArrivalTime,
          latestArrivalTime,
        },
        livePlayers: playerRows,
        todaySessions,
        ground: await store.getActiveGround(),
        settings,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load admin dashboard: ' + err.message });
  }
}

export async function correctAttendanceSession(req, res) {
  try {
    const { id } = req.params;
    const { newStatus, newDepartureTime, reason } = req.body || {};
    if (!reason || String(reason).trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'A clear correction reason (at least 5 characters) is required for audit traceability.',
      });
    }
    if (!['COMPLETED', 'AUTO_EXPIRED'].includes(newStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid target status. Must be COMPLETED or AUTO_EXPIRED.',
      });
    }

    const existing = await store.getSessionById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Attendance session not found.' });
    }

    const updated = await store.correctSession(id, {
      correctedBy: req.user.id,
      newStatus,
      newDepartureTime: newDepartureTime || null,
      reason: String(reason).trim(),
    });

    await store.createAuditLog({
      actor_id: req.user.id,
      actor_name: req.user.name,
      action: 'ATTENDANCE_CORRECTED',
      entity_type: 'attendance_sessions',
      entity_id: String(id),
      previous_value_json: {
        status: existing.status,
        actual_departure_time: existing.actual_departure_time,
      },
      new_value_json: {
        status: updated.status,
        actual_departure_time: updated.actual_departure_time,
      },
      reason: String(reason).trim(),
    });

    emitEvent('dashboard:refresh', { reason: 'ATTENDANCE_CORRECTED', sessionId: id });
    return res.json({
      success: true,
      message: 'Attendance session corrected and logged in audit trail.',
      data: updated,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Correction failed: ' + err.message });
  }
}
