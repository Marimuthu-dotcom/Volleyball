import { store } from '../services/store.js';
import { emitEvent } from '../config/socket.js';

export async function listPlayers(req, res) {
  try {
    const users = await store.listUsers();
    const sessions = await store.listSessions();

    const enriched = users.map((u) => {
      const userSessions = sessions.filter((s) => Number(s.user_id) === Number(u.id));
      const activeSession = userSessions.find((s) => s.status === 'PRESENT') || null;
      const attendedDays = new Set(userSessions.map((s) => String(s.business_date).slice(0, 10))).size;
      const totalRecordedMinutes = userSessions
        .filter((s) => s.status === 'COMPLETED')
        .reduce((sum, s) => sum + Number(s.duration_minutes || 0), 0);

      return {
        ...u,
        current_attendance_status: activeSession ? 'PRESENT' : 'NOT_PRESENT',
        total_attendance_days: attendedDays,
        total_sessions: userSessions.length,
        total_recorded_minutes: totalRecordedMinutes,
      };
    });

    return res.json({
      success: true,
      message: 'Players retrieved.',
      data: enriched,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to list players: ' + err.message });
  }
}

export async function getPlayerDetails(req, res) {
  try {
    const { id } = req.params;
    const user = await store.getUserById(id);
    if (!user || user.status === 'REMOVED') {
      return res.status(404).json({ success: false, message: 'Player not found.' });
    }
    const { password_hash, ...safeUser } = user;
    const sessions = await store.listSessions({ userId: id });
    return res.json({
      success: true,
      message: 'Player details retrieved.',
      data: {
        player: {
          ...safeUser,
          is_admin: Boolean(user.is_admin),
          is_player: Boolean(user.is_player),
        },
        sessions,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load player details: ' + err.message });
  }
}

export async function invitePlayer(req, res) {
  try {
    const { email, name, phone, position, is_admin } = req.body || {};
    if (!email || !name) {
      return res.status(400).json({ success: false, message: 'Player name and email are required.' });
    }
    const existing = await store.getUserByEmail(String(email).trim());
    if (existing && existing.status !== 'REMOVED') {
      return res.status(409).json({ success: false, message: 'A player with this email already exists.' });
    }

    const invite = await store.createInvitation({
      email: String(email).trim(),
      name: String(name).trim(),
      phone: phone ? String(phone).trim() : null,
      position: position || 'All-Rounder',
      is_admin: Boolean(is_admin),
      invited_by: req.user.id,
    });

    await store.createAuditLog({
      actor_id: req.user.id,
      actor_name: req.user.name,
      action: 'PLAYER_INVITED',
      entity_type: 'player_invitations',
      entity_id: String(invite.id),
      previous_value_json: null,
      new_value_json: { email: invite.email, name: invite.name, is_admin: Boolean(invite.is_admin) },
      reason: 'Administrator invited new player to club roster',
    });

    const notif = await store.createNotification({
      user_id: null,
      type: 'INVITATION',
      title: 'Player Invitation Created',
      message: `Invitation issued for ${invite.name} (${invite.email}).`,
      metadata_json: { token: invite.token },
    });
    emitEvent('notification:new', notif, 'admins');

    return res.status(201).json({
      success: true,
      message: 'Player invitation created successfully.',
      data: invite,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to create invitation: ' + err.message });
  }
}

export async function listInvitations(req, res) {
  const invites = await store.listInvitations();
  return res.json({ success: true, message: 'Invitations retrieved.', data: invites });
}

export async function updatePlayer(req, res) {
  try {
    const { id } = req.params;
    const existing = await store.getUserById(id);
    if (!existing || existing.status === 'REMOVED') {
      return res.status(404).json({ success: false, message: 'Player not found.' });
    }

    const { name, phone, position, jersey_number, is_admin, is_player } = req.body || {};
    const updated = await store.updateUser(id, {
      name: name !== undefined ? String(name).trim() : existing.name,
      phone: phone !== undefined ? String(phone).trim() : existing.phone,
      position: position !== undefined ? String(position).trim() : existing.position,
      jersey_number: jersey_number !== undefined && jersey_number !== '' ? Number(jersey_number) : existing.jersey_number,
      is_admin: is_admin !== undefined ? Boolean(is_admin) : Boolean(existing.is_admin),
      is_player: is_player !== undefined ? Boolean(is_player) : Boolean(existing.is_player),
    });

    await store.createAuditLog({
      actor_id: req.user.id,
      actor_name: req.user.name,
      action: 'PLAYER_UPDATED',
      entity_type: 'users',
      entity_id: String(id),
      previous_value_json: {
        name: existing.name,
        position: existing.position,
        is_admin: Boolean(existing.is_admin),
        is_player: Boolean(existing.is_player),
      },
      new_value_json: {
        name: updated.name,
        position: updated.position,
        is_admin: updated.is_admin,
        is_player: updated.is_player,
      },
      reason: 'Administrator updated player details',
    });

    emitEvent('dashboard:refresh', { reason: 'PLAYER_UPDATED' });
    return res.json({ success: true, message: 'Player updated successfully.', data: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update player: ' + err.message });
  }
}

export async function changePlayerStatus(req, res) {
  try {
    const { id } = req.params;
    const { status, reason } = req.body || {};
    if (!['ACTIVE', 'DEACTIVATED', 'REMOVED'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }
    const existing = await store.getUserById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Player not found.' });
    }
    if (Number(existing.id) === Number(req.user.id) && status !== 'ACTIVE') {
      return res.status(400).json({ success: false, message: 'You cannot deactivate or remove your own active admin account.' });
    }

    const updated = await store.updateUser(id, { status });
    const actionMap = {
      ACTIVE: 'PLAYER_REACTIVATED',
      DEACTIVATED: 'PLAYER_DEACTIVATED',
      REMOVED: 'PLAYER_REMOVED',
    };

    await store.createAuditLog({
      actor_id: req.user.id,
      actor_name: req.user.name,
      action: actionMap[status],
      entity_type: 'users',
      entity_id: String(id),
      previous_value_json: { status: existing.status },
      new_value_json: { status },
      reason: reason || `Membership status changed to ${status}. Historical attendance records preserved.`,
    });

    const notif = await store.createNotification({
      user_id: Number(id),
      type: 'ACCOUNT_STATUS',
      title: `Account ${status === 'ACTIVE' ? 'Reactivated' : status === 'DEACTIVATED' ? 'Deactivated' : 'Removed'}`,
      message: `Your membership status was updated to ${status} by ${req.user.name}.`,
      metadata_json: { status },
    });
    emitEvent('notification:new', notif, `user:${id}`);
    emitEvent('notification:new', notif, 'admins');
    emitEvent('dashboard:refresh', { reason: 'PLAYER_STATUS_CHANGED' });

    return res.json({
      success: true,
      message: `Player status updated to ${status}. All historical attendance records remain preserved.`,
      data: updated,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update player status: ' + err.message });
  }
}
