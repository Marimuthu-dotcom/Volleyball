import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { getPool, isMysqlConnected } from '../config/database.js';
import { DEFAULT_TIMEZONE, getBusinessDate, buildZonedIsoTimestamp, diffMinutes } from '../utils/timezone.js';

function createInitialMemoryState() {
  return {
    nextIds: {
      users: 10,
      invitations: 3,
      passwordResets: 1,
      groundConfigs: 3,
      sessions: 100,
      corrections: 2,
      notifications: 20,
      announcements: 4,
      auditLogs: 10,
    },
    users: [],
    invitations: [],
    passwordResets: [],
    groundConfigs: [],
    systemSettings: {
      id: 1,
      daily_expiry_time: '21:00',
      expiry_policy: 'APPLY_IMMEDIATELY',
      reminder_minutes_before: 15,
      reminders_enabled: 1,
      notifications_enabled: 1,
      timezone: DEFAULT_TIMEZONE,
      updated_by: 1,
      updated_at: new Date().toISOString(),
    },
    sessions: [],
    corrections: [],
    notifications: [],
    announcements: [],
    auditLogs: [],
    demoSeeded: false,
  };
}

const mem = createInitialMemoryState();

function sanitizeUser(u) {
  if (!u) return null;
  const { password_hash, ...safe } = u;
  return {
    ...safe,
    is_admin: Boolean(u.is_admin),
    is_player: Boolean(u.is_player),
  };
}

function seedDemoDataInMemory() {
  const now = new Date();
  const adminHash = bcrypt.hashSync('Admin@123', 10);
  const playerHash = bcrypt.hashSync('Player@123', 10);

  mem.users = [
    {
      id: 1,
      name: 'Arjun Karthik',
      email: 'admin@courtpulse.in',
      phone: '+91 98401 11220',
      position: 'Setter / Club Captain',
      jersey_number: 1,
      avatar_url: null,
      password_hash: adminHash,
      is_admin: 1,
      is_player: 1,
      status: 'ACTIVE',
      invited_by: null,
      created_at: new Date(now.getTime() - 45 * 86400000).toISOString(),
      updated_at: now.toISOString(),
      is_demo_seed: true,
    },
    {
      id: 2,
      name: 'Ravi Shankar',
      email: 'ravi@courtpulse.in',
      phone: '+91 98402 33441',
      position: 'Outside Hitter',
      jersey_number: 7,
      avatar_url: null,
      password_hash: playerHash,
      is_admin: 0,
      is_player: 1,
      status: 'ACTIVE',
      invited_by: 1,
      created_at: new Date(now.getTime() - 40 * 86400000).toISOString(),
      updated_at: now.toISOString(),
      is_demo_seed: true,
    },
    {
      id: 3,
      name: 'Meera Nair',
      email: 'meera@courtpulse.in',
      phone: '+91 98403 55662',
      position: 'Libero',
      jersey_number: 12,
      avatar_url: null,
      password_hash: playerHash,
      is_admin: 0,
      is_player: 1,
      status: 'ACTIVE',
      invited_by: 1,
      created_at: new Date(now.getTime() - 35 * 86400000).toISOString(),
      updated_at: now.toISOString(),
      is_demo_seed: true,
    },
    {
      id: 4,
      name: 'Vikramaditya Rao',
      email: 'vikram@courtpulse.in',
      phone: '+91 98404 77883',
      position: 'Middle Blocker',
      jersey_number: 9,
      avatar_url: null,
      password_hash: playerHash,
      is_admin: 0,
      is_player: 1,
      status: 'ACTIVE',
      invited_by: 1,
      created_at: new Date(now.getTime() - 30 * 86400000).toISOString(),
      updated_at: now.toISOString(),
      is_demo_seed: true,
    },
    {
      id: 5,
      name: 'Sneha Sundaram',
      email: 'sneha@courtpulse.in',
      phone: '+91 98405 99004',
      position: 'Opposite Hitter',
      jersey_number: 4,
      avatar_url: null,
      password_hash: playerHash,
      is_admin: 0,
      is_player: 1,
      status: 'ACTIVE',
      invited_by: 1,
      created_at: new Date(now.getTime() - 25 * 86400000).toISOString(),
      updated_at: now.toISOString(),
      is_demo_seed: true,
    },
    {
      id: 6,
      name: 'Deepak Menon',
      email: 'deepak@courtpulse.in',
      phone: '+91 98406 22115',
      position: 'Defensive Specialist',
      jersey_number: 15,
      avatar_url: null,
      password_hash: playerHash,
      is_admin: 0,
      is_player: 1,
      status: 'DEACTIVATED',
      invited_by: 1,
      created_at: new Date(now.getTime() - 50 * 86400000).toISOString(),
      updated_at: new Date(now.getTime() - 5 * 86400000).toISOString(),
      is_demo_seed: true,
    },
  ];

  mem.groundConfigs = [
    {
      id: 1,
      ground_name: 'Practice Court B (North Park)',
      address: 'North Park Sports Avenue, Chennai',
      latitude: 13.0815,
      longitude: 80.269,
      permitted_radius_meters: 60,
      max_accuracy_meters: 100,
      is_active: 0,
      updated_by: 1,
      created_at: new Date(now.getTime() - 40 * 86400000).toISOString(),
    },
    {
      id: 2,
      ground_name: 'Main Volleyball Court — Central Sports Complex',
      address: 'Central Sports Complex, Jawaharlal Nehru Stadium Rd, Chennai',
      latitude: 13.0827,
      longitude: 80.2707,
      permitted_radius_meters: 50,
      max_accuracy_meters: 100,
      is_active: 1,
      updated_by: 1,
      created_at: new Date(now.getTime() - 20 * 86400000).toISOString(),
    },
  ];

  mem.invitations = [
    {
      id: 1,
      email: 'kavya@courtpulse.in',
      name: 'Kavya Krishnan',
      phone: '+91 98407 44556',
      position: 'Setter',
      token: 'INV-KAVYA-2026',
      is_admin: 0,
      invited_by: 1,
      status: 'PENDING',
      expires_at: new Date(now.getTime() + 7 * 86400000).toISOString(),
      created_at: new Date(now.getTime() - 1 * 86400000).toISOString(),
    },
  ];

  // Historical past-day completed & auto-expired sessions (never fabricating live today presence!)
  const sessions = [];
  let sid = 1;
  const activeGround = mem.groundConfigs[1];

  const playerIds = [1, 2, 3, 4, 5, 6];
  for (let daysAgo = 14; daysAgo >= 1; daysAgo--) {
    const d = new Date(now.getTime() - daysAgo * 86400000);
    const bDate = getBusinessDate(d, DEFAULT_TIMEZONE);

    playerIds.forEach((uid, idx) => {
      // Deactivated player 6 only attended days > 6 ago
      if (uid === 6 && daysAgo <= 6) return;
      // Vary attendance realistically
      if ((daysAgo + idx) % 4 === 3) return;

      const arrivalHour = 17 + (idx % 2); // 17:xx or 18:xx
      const arrivalMin = idx % 2 === 0 ? '15' : '40';
      const arrivalIso = buildZonedIsoTimestamp(
        bDate,
        `${String(arrivalHour).padStart(2, '0')}:${arrivalMin}`,
        DEFAULT_TIMEZONE
      );

      // Simulate occasional auto-expiry and occasional multiple sessions per day
      const isAutoExpired = uid === 4 && daysAgo % 5 === 0;
      const hasSecondSession = uid === 2 && daysAgo % 3 === 1;

      if (isAutoExpired) {
        const closureIso = buildZonedIsoTimestamp(bDate, '21:00', DEFAULT_TIMEZONE);
        sessions.push({
          id: sid++,
          user_id: uid,
          business_date: bDate,
          session_number: 1,
          arrival_time: arrivalIso,
          actual_departure_time: null,
          system_closure_time: closureIso,
          status: 'AUTO_EXPIRED',
          closure_reason: 'AUTO_EXPIRED',
          duration_minutes: null,
          arrival_lat: 13.08272,
          arrival_lng: 80.27074,
          arrival_accuracy_meters: 14,
          arrival_distance_meters: 8.4,
          ground_config_id: activeGround.id,
          ground_name_snapshot: activeGround.ground_name,
          ground_lat_snapshot: activeGround.latitude,
          ground_lng_snapshot: activeGround.longitude,
          ground_radius_snapshot: activeGround.permitted_radius_meters,
          reminder_sent: 1,
          is_corrected: 0,
          created_at: arrivalIso,
          updated_at: closureIso,
          is_demo_seed: true,
        });
      } else {
        const depHour = hasSecondSession ? 18 : 19;
        const depMin = hasSecondSession ? '15' : String(10 + ((idx * 11) % 45)).padStart(2, '0');
        const depIso = buildZonedIsoTimestamp(
          bDate,
          `${String(depHour).padStart(2, '0')}:${depMin}`,
          DEFAULT_TIMEZONE
        );
        sessions.push({
          id: sid++,
          user_id: uid,
          business_date: bDate,
          session_number: 1,
          arrival_time: arrivalIso,
          actual_departure_time: depIso,
          system_closure_time: null,
          status: 'COMPLETED',
          closure_reason: 'MANUAL_DEPARTURE',
          duration_minutes: diffMinutes(arrivalIso, depIso),
          arrival_lat: 13.08271,
          arrival_lng: 80.27072,
          arrival_accuracy_meters: 12,
          arrival_distance_meters: 6.2,
          ground_config_id: activeGround.id,
          ground_name_snapshot: activeGround.ground_name,
          ground_lat_snapshot: activeGround.latitude,
          ground_lng_snapshot: activeGround.longitude,
          ground_radius_snapshot: activeGround.permitted_radius_meters,
          reminder_sent: 0,
          is_corrected: 0,
          created_at: arrivalIso,
          updated_at: depIso,
          is_demo_seed: true,
        });

        if (hasSecondSession) {
          const arr2 = buildZonedIsoTimestamp(bDate, '19:00', DEFAULT_TIMEZONE);
          const dep2 = buildZonedIsoTimestamp(bDate, '20:25', DEFAULT_TIMEZONE);
          sessions.push({
            id: sid++,
            user_id: uid,
            business_date: bDate,
            session_number: 2,
            arrival_time: arr2,
            actual_departure_time: dep2,
            system_closure_time: null,
            status: 'COMPLETED',
            closure_reason: 'MANUAL_DEPARTURE',
            duration_minutes: diffMinutes(arr2, dep2),
            arrival_lat: 13.08269,
            arrival_lng: 80.27068,
            arrival_accuracy_meters: 11,
            arrival_distance_meters: 5.1,
            ground_config_id: activeGround.id,
            ground_name_snapshot: activeGround.ground_name,
            ground_lat_snapshot: activeGround.latitude,
            ground_lng_snapshot: activeGround.longitude,
            ground_radius_snapshot: activeGround.permitted_radius_meters,
            reminder_sent: 0,
            is_corrected: 0,
            created_at: arr2,
            updated_at: dep2,
            is_demo_seed: true,
          });
        }
      }
    });
  }

  mem.sessions = sessions;
  mem.nextIds.sessions = sid + 1;

  mem.announcements = [
    {
      id: 1,
      title: 'Evening Practice Session — 5:30 PM Start',
      message: 'Warm-up drills start sharply at 5:30 PM on Main Volleyball Court. Please verify GPS attendance upon arrival.',
      category: 'SESSION',
      scheduled_for: 'Today · 5:30 PM IST',
      is_active: 1,
      created_by: 1,
      updated_by: 1,
      created_at: new Date(now.getTime() - 3 * 3600000).toISOString(),
      updated_at: new Date(now.getTime() - 3 * 3600000).toISOString(),
    },
    {
      id: 2,
      title: 'Inter-Club Tournament Practice Match',
      message: 'Special 5-set practice fixture scheduled this Saturday morning. Libero and setter rotation review begins 30 minutes prior.',
      category: 'TOURNAMENT',
      scheduled_for: 'Saturday · 6:15 AM IST',
      is_active: 1,
      created_by: 1,
      updated_by: 1,
      created_at: new Date(now.getTime() - 24 * 3600000).toISOString(),
      updated_at: new Date(now.getTime() - 24 * 3600000).toISOString(),
    },
  ];

  mem.notifications = [
    {
      id: 1,
      user_id: null,
      type: 'ANNOUNCEMENT',
      title: 'New Announcement: Evening Practice Session',
      message: 'Warm-up drills start sharply at 5:30 PM on Main Volleyball Court.',
      metadata_json: { announcement_id: 1 },
      is_read: 0,
      created_at: new Date(now.getTime() - 3 * 3600000).toISOString(),
    },
    {
      id: 2,
      user_id: 4,
      type: 'AUTO_EXPIRED',
      title: 'Session Automatically Closed',
      message: 'Your previous evening session was auto-expired at 21:00 IST because no manual departure was recorded.',
      metadata_json: { closure_reason: 'AUTO_EXPIRED' },
      is_read: 0,
      created_at: new Date(now.getTime() - 86400000).toISOString(),
    },
  ];

  mem.auditLogs = [
    {
      id: 1,
      actor_id: 1,
      actor_name: 'Arjun Karthik',
      action: 'GROUND_LOCATION_UPDATED',
      entity_type: 'ground_configs',
      entity_id: '2',
      previous_value_json: { ground_name: 'Practice Court B (North Park)', permitted_radius_meters: 60 },
      new_value_json: { ground_name: 'Main Volleyball Court — Central Sports Complex', permitted_radius_meters: 50 },
      reason: 'Switched primary court to Central Sports Complex main court',
      created_at: new Date(now.getTime() - 20 * 86400000).toISOString(),
    },
    {
      id: 2,
      actor_id: 1,
      actor_name: 'Arjun Karthik',
      action: 'PLAYER_DEACTIVATED',
      entity_type: 'users',
      entity_id: '6',
      previous_value_json: { status: 'ACTIVE' },
      new_value_json: { status: 'DEACTIVATED' },
      reason: 'Temporary injury recovery leave',
      created_at: new Date(now.getTime() - 5 * 86400000).toISOString(),
    },
  ];

  mem.demoSeeded = true;
}

seedDemoDataInMemory();

export const store = {
  isDemoSeeded() {
    return mem.demoSeeded;
  },

  async clearDemoAttendanceData(actor) {
    if (isMysqlConnected()) {
      const pool = getPool();
      await pool.query('DELETE FROM attendance_corrections');
      await pool.query('DELETE FROM attendance_sessions');
      return { cleared: true };
    }
    mem.sessions = [];
    mem.corrections = [];
    mem.demoSeeded = false;
    await this.createAuditLog({
      actor_id: actor.id,
      actor_name: actor.name,
      action: 'DEMO_DATA_CLEARED',
      entity_type: 'attendance_sessions',
      entity_id: 'all',
      previous_value_json: null,
      new_value_json: { sessions_count: 0 },
      reason: 'Cleared sample attendance sessions to inspect empty database state',
    });
    return { cleared: true };
  },

  async restoreDemoData(actor) {
    if (!isMysqlConnected()) {
      seedDemoDataInMemory();
      await this.createAuditLog({
        actor_id: actor.id,
        actor_name: actor.name,
        action: 'DEMO_DATA_RESTORED',
        entity_type: 'attendance_sessions',
        entity_id: 'seed',
        previous_value_json: null,
        new_value_json: { demoSeeded: true },
        reason: 'Restored sample historical club attendance dataset',
      });
    }
    return { restored: true };
  },

  // --- USERS ---
  async getUserByEmail(email) {
    if (isMysqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
      return rows[0] || null;
    }
    return mem.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase()) || null;
  },

  async getUserById(id) {
    if (isMysqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
      return rows[0] || null;
    }
    return mem.users.find((u) => Number(u.id) === Number(id)) || null;
  },

  async listUsers({ includeRemoved = false } = {}) {
    if (isMysqlConnected()) {
      const sql = includeRemoved
        ? 'SELECT * FROM users ORDER BY created_at DESC'
        : "SELECT * FROM users WHERE status != 'REMOVED' ORDER BY created_at DESC";
      const [rows] = await getPool().query(sql);
      return rows.map(sanitizeUser);
    }
    return mem.users
      .filter((u) => includeRemoved || u.status !== 'REMOVED')
      .map(sanitizeUser);
  },

  async createUser(data) {
    const nowIso = new Date().toISOString();
    if (isMysqlConnected()) {
      const [result] = await getPool().query(
        `INSERT INTO users (name, email, phone, position, jersey_number, avatar_url, password_hash, is_admin, is_player, status, invited_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.name,
          data.email,
          data.phone || null,
          data.position || 'All-Rounder',
          data.jersey_number || null,
          data.avatar_url || null,
          data.password_hash,
          data.is_admin ? 1 : 0,
          data.is_player !== undefined ? (data.is_player ? 1 : 0) : 1,
          data.status || 'ACTIVE',
          data.invited_by || null,
        ]
      );
      return sanitizeUser(await this.getUserById(result.insertId));
    }
    const newUser = {
      id: mem.nextIds.users++,
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      position: data.position || 'All-Rounder',
      jersey_number: data.jersey_number || null,
      avatar_url: data.avatar_url || null,
      password_hash: data.password_hash,
      is_admin: data.is_admin ? 1 : 0,
      is_player: data.is_player !== undefined ? (data.is_player ? 1 : 0) : 1,
      status: data.status || 'ACTIVE',
      invited_by: data.invited_by || null,
      created_at: nowIso,
      updated_at: nowIso,
      is_demo_seed: false,
    };
    mem.users.unshift(newUser);
    return sanitizeUser(newUser);
  },

  async updateUser(id, updates) {
    const nowIso = new Date().toISOString();
    if (isMysqlConnected()) {
      const allowed = ['name', 'phone', 'position', 'jersey_number', 'avatar_url', 'is_admin', 'is_player', 'status', 'password_hash'];
      const fields = [];
      const values = [];
      for (const key of allowed) {
        if (updates[key] !== undefined) {
          fields.push(`${key} = ?`);
          if (key === 'is_admin' || key === 'is_player') {
            values.push(updates[key] ? 1 : 0);
          } else {
            values.push(updates[key]);
          }
        }
      }
      if (fields.length === 0) return sanitizeUser(await this.getUserById(id));
      values.push(id);
      await getPool().query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
      return sanitizeUser(await this.getUserById(id));
    }
    const idx = mem.users.findIndex((u) => Number(u.id) === Number(id));
    if (idx === -1) return null;
    mem.users[idx] = {
      ...mem.users[idx],
      ...updates,
      is_admin: updates.is_admin !== undefined ? (updates.is_admin ? 1 : 0) : mem.users[idx].is_admin,
      is_player: updates.is_player !== undefined ? (updates.is_player ? 1 : 0) : mem.users[idx].is_player,
      updated_at: nowIso,
    };
    return sanitizeUser(mem.users[idx]);
  },

  // --- INVITATIONS & PASSWORD RESETS ---
  async createInvitation(data) {
    const token = data.token || `INV-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
    if (isMysqlConnected()) {
      const [res] = await getPool().query(
        `INSERT INTO player_invitations (email, name, phone, position, token, is_admin, invited_by, status, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
        [data.email, data.name, data.phone || null, data.position || 'All-Rounder', token, data.is_admin ? 1 : 0, data.invited_by, expiresAt.slice(0, 19).replace('T', ' ')]
      );
      const [rows] = await getPool().query('SELECT * FROM player_invitations WHERE id = ?', [res.insertId]);
      return rows[0];
    }
    const invite = {
      id: mem.nextIds.invitations++,
      email: data.email,
      name: data.name,
      phone: data.phone || null,
      position: data.position || 'All-Rounder',
      token,
      is_admin: data.is_admin ? 1 : 0,
      invited_by: data.invited_by,
      status: 'PENDING',
      expires_at: expiresAt,
      created_at: new Date().toISOString(),
    };
    mem.invitations.unshift(invite);
    return invite;
  },

  async listInvitations() {
    if (isMysqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM player_invitations ORDER BY created_at DESC');
      return rows;
    }
    return [...mem.invitations];
  },

  async getInvitationByToken(token) {
    if (isMysqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM player_invitations WHERE token = ? LIMIT 1', [token]);
      return rows[0] || null;
    }
    return mem.invitations.find((i) => i.token === token) || null;
  },

  async markInvitationAccepted(id) {
    if (isMysqlConnected()) {
      await getPool().query("UPDATE player_invitations SET status = 'ACCEPTED' WHERE id = ?", [id]);
      return;
    }
    const inv = mem.invitations.find((i) => Number(i.id) === Number(id));
    if (inv) inv.status = 'ACCEPTED';
  },

  async createPasswordReset(userId) {
    const token = `RST-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
    const expiresAt = new Date(Date.now() + 3600000).toISOString();
    if (isMysqlConnected()) {
      await getPool().query(
        'INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)',
        [userId, token, expiresAt.slice(0, 19).replace('T', ' ')]
      );
      return { token, expires_at: expiresAt };
    }
    mem.passwordResets.push({
      id: mem.nextIds.passwordResets++,
      user_id: userId,
      token,
      expires_at: expiresAt,
      used_at: null,
      created_at: new Date().toISOString(),
    });
    return { token, expires_at: expiresAt };
  },

  async getPasswordReset(token) {
    if (isMysqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM password_resets WHERE token = ? LIMIT 1', [token]);
      return rows[0] || null;
    }
    return mem.passwordResets.find((r) => r.token === token) || null;
  },

  async markPasswordResetUsed(id) {
    const nowIso = new Date().toISOString();
    if (isMysqlConnected()) {
      await getPool().query('UPDATE password_resets SET used_at = ? WHERE id = ?', [nowIso.slice(0, 19).replace('T', ' '), id]);
      return;
    }
    const r = mem.passwordResets.find((x) => Number(x.id) === Number(id));
    if (r) r.used_at = nowIso;
  },

  // --- GROUND CONFIGS ---
  async getActiveGround() {
    if (isMysqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM ground_configs WHERE is_active = 1 ORDER BY id DESC LIMIT 1');
      return rows[0] || null;
    }
    return mem.groundConfigs.find((g) => Number(g.is_active) === 1) || mem.groundConfigs[0] || null;
  },

  async listGroundHistory() {
    if (isMysqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM ground_configs ORDER BY id DESC');
      return rows;
    }
    return [...mem.groundConfigs].sort((a, b) => b.id - a.id);
  },

  async saveGroundConfig(data) {
    if (isMysqlConnected()) {
      await getPool().query('UPDATE ground_configs SET is_active = 0 WHERE is_active = 1');
      const [res] = await getPool().query(
        `INSERT INTO ground_configs (ground_name, address, latitude, longitude, permitted_radius_meters, max_accuracy_meters, is_active, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
        [
          data.ground_name,
          data.address || '',
          Number(data.latitude),
          Number(data.longitude),
          Number(data.permitted_radius_meters || 50),
          Number(data.max_accuracy_meters || 100),
          data.updated_by,
        ]
      );
      const [rows] = await getPool().query('SELECT * FROM ground_configs WHERE id = ?', [res.insertId]);
      return rows[0];
    }
    mem.groundConfigs.forEach((g) => {
      g.is_active = 0;
    });
    const next = {
      id: mem.nextIds.groundConfigs++,
      ground_name: data.ground_name,
      address: data.address || '',
      latitude: Number(data.latitude),
      longitude: Number(data.longitude),
      permitted_radius_meters: Number(data.permitted_radius_meters || 50),
      max_accuracy_meters: Number(data.max_accuracy_meters || 100),
      is_active: 1,
      updated_by: data.updated_by,
      created_at: new Date().toISOString(),
    };
    mem.groundConfigs.push(next);
    return next;
  },

  // --- SYSTEM SETTINGS ---
  async getSystemSettings() {
    if (isMysqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM system_settings ORDER BY id ASC LIMIT 1');
      return rows[0] || mem.systemSettings;
    }
    return { ...mem.systemSettings };
  },

  async updateSystemSettings(updates) {
    const nowIso = new Date().toISOString();
    if (isMysqlConnected()) {
      const current = await this.getSystemSettings();
      await getPool().query(
        `UPDATE system_settings
         SET daily_expiry_time = ?, expiry_policy = ?, reminder_minutes_before = ?, reminders_enabled = ?, notifications_enabled = ?, timezone = ?, updated_by = ?
         WHERE id = ?`,
        [
          updates.daily_expiry_time || current.daily_expiry_time,
          updates.expiry_policy || current.expiry_policy,
          updates.reminder_minutes_before ?? current.reminder_minutes_before,
          updates.reminders_enabled !== undefined ? (updates.reminders_enabled ? 1 : 0) : current.reminders_enabled,
          updates.notifications_enabled !== undefined ? (updates.notifications_enabled ? 1 : 0) : current.notifications_enabled,
          updates.timezone || current.timezone,
          updates.updated_by || current.updated_by,
          current.id,
        ]
      );
      return this.getSystemSettings();
    }
    mem.systemSettings = {
      ...mem.systemSettings,
      ...updates,
      reminders_enabled:
        updates.reminders_enabled !== undefined ? (updates.reminders_enabled ? 1 : 0) : mem.systemSettings.reminders_enabled,
      notifications_enabled:
        updates.notifications_enabled !== undefined
          ? (updates.notifications_enabled ? 1 : 0)
          : mem.systemSettings.notifications_enabled,
      updated_at: nowIso,
    };
    return { ...mem.systemSettings };
  },

  // --- ATTENDANCE SESSIONS ---
  async getActiveSessionForUser(userId) {
    if (isMysqlConnected()) {
      const [rows] = await getPool().query(
        "SELECT * FROM attendance_sessions WHERE user_id = ? AND status = 'PRESENT' ORDER BY id DESC LIMIT 1",
        [userId]
      );
      return rows[0] || null;
    }
    return mem.sessions.find((s) => Number(s.user_id) === Number(userId) && s.status === 'PRESENT') || null;
  },

  async countUserSessionsOnDate(userId, businessDate) {
    if (isMysqlConnected()) {
      const [rows] = await getPool().query(
        'SELECT COUNT(*) AS cnt FROM attendance_sessions WHERE user_id = ? AND business_date = ?',
        [userId, businessDate]
      );
      return Number(rows[0]?.cnt || 0);
    }
    return mem.sessions.filter(
      (s) => Number(s.user_id) === Number(userId) && s.business_date === businessDate
    ).length;
  },

  async createAttendanceSession(data) {
    const nowIso = new Date().toISOString();
    if (isMysqlConnected()) {
      const [res] = await getPool().query(
        `INSERT INTO attendance_sessions (
          user_id, business_date, session_number, arrival_time, status,
          arrival_lat, arrival_lng, arrival_accuracy_meters, arrival_distance_meters,
          ground_config_id, ground_name_snapshot, ground_lat_snapshot, ground_lng_snapshot, ground_radius_snapshot
        ) VALUES (?, ?, ?, ?, 'PRESENT', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.user_id,
          data.business_date,
          data.session_number,
          data.arrival_time.slice(0, 19).replace('T', ' '),
          data.arrival_lat,
          data.arrival_lng,
          data.arrival_accuracy_meters,
          data.arrival_distance_meters,
          data.ground_config_id,
          data.ground_name_snapshot,
          data.ground_lat_snapshot,
          data.ground_lng_snapshot,
          data.ground_radius_snapshot,
        ]
      );
      const [rows] = await getPool().query('SELECT * FROM attendance_sessions WHERE id = ?', [res.insertId]);
      return rows[0];
    }
    const session = {
      id: mem.nextIds.sessions++,
      user_id: data.user_id,
      business_date: data.business_date,
      session_number: data.session_number,
      arrival_time: data.arrival_time,
      actual_departure_time: null,
      system_closure_time: null,
      status: 'PRESENT',
      closure_reason: null,
      duration_minutes: null,
      arrival_lat: data.arrival_lat,
      arrival_lng: data.arrival_lng,
      arrival_accuracy_meters: data.arrival_accuracy_meters,
      arrival_distance_meters: data.arrival_distance_meters,
      ground_config_id: data.ground_config_id,
      ground_name_snapshot: data.ground_name_snapshot,
      ground_lat_snapshot: data.ground_lat_snapshot,
      ground_lng_snapshot: data.ground_lng_snapshot,
      ground_radius_snapshot: data.ground_radius_snapshot,
      reminder_sent: 0,
      is_corrected: 0,
      created_at: nowIso,
      updated_at: nowIso,
      is_demo_seed: false,
    };
    mem.sessions.unshift(session);
    return session;
  },

  async closeSessionManually(sessionId, departureTimeIso, durationMinutes) {
    const nowIso = new Date().toISOString();
    if (isMysqlConnected()) {
      await getPool().query(
        `UPDATE attendance_sessions
         SET actual_departure_time = ?, status = 'COMPLETED', closure_reason = 'MANUAL_DEPARTURE', duration_minutes = ?
         WHERE id = ? AND status = 'PRESENT'`,
        [departureTimeIso.slice(0, 19).replace('T', ' '), durationMinutes, sessionId]
      );
      const [rows] = await getPool().query('SELECT * FROM attendance_sessions WHERE id = ?', [sessionId]);
      return rows[0];
    }
    const idx = mem.sessions.findIndex((s) => Number(s.id) === Number(sessionId));
    if (idx === -1) return null;
    mem.sessions[idx] = {
      ...mem.sessions[idx],
      actual_departure_time: departureTimeIso,
      system_closure_time: null,
      status: 'COMPLETED',
      closure_reason: 'MANUAL_DEPARTURE',
      duration_minutes: durationMinutes,
      updated_at: nowIso,
    };
    return mem.sessions[idx];
  },

  async autoExpireSession(sessionId, systemClosureIso) {
    const nowIso = new Date().toISOString();
    if (isMysqlConnected()) {
      await getPool().query(
        `UPDATE attendance_sessions
         SET actual_departure_time = NULL, system_closure_time = ?, status = 'AUTO_EXPIRED', closure_reason = 'AUTO_EXPIRED', duration_minutes = NULL
         WHERE id = ? AND status = 'PRESENT'`,
        [systemClosureIso.slice(0, 19).replace('T', ' '), sessionId]
      );
      const [rows] = await getPool().query('SELECT * FROM attendance_sessions WHERE id = ?', [sessionId]);
      return rows[0];
    }
    const idx = mem.sessions.findIndex((s) => Number(s.id) === Number(sessionId));
    if (idx === -1) return null;
    mem.sessions[idx] = {
      ...mem.sessions[idx],
      actual_departure_time: null,
      system_closure_time: systemClosureIso,
      status: 'AUTO_EXPIRED',
      closure_reason: 'AUTO_EXPIRED',
      duration_minutes: null,
      updated_at: nowIso,
    };
    return mem.sessions[idx];
  },

  async markSessionReminderSent(sessionId) {
    if (isMysqlConnected()) {
      await getPool().query('UPDATE attendance_sessions SET reminder_sent = 1 WHERE id = ?', [sessionId]);
      return;
    }
    const s = mem.sessions.find((x) => Number(x.id) === Number(sessionId));
    if (s) s.reminder_sent = 1;
  },

  async listAllActiveSessions() {
    if (isMysqlConnected()) {
      const [rows] = await getPool().query("SELECT * FROM attendance_sessions WHERE status = 'PRESENT'");
      return rows;
    }
    return mem.sessions.filter((s) => s.status === 'PRESENT');
  },

  async getSessionById(id) {
    if (isMysqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM attendance_sessions WHERE id = ? LIMIT 1', [id]);
      return rows[0] || null;
    }
    return mem.sessions.find((s) => Number(s.id) === Number(id)) || null;
  },

  async listSessions({ userId, startDate, endDate, status } = {}) {
    if (isMysqlConnected()) {
      const clauses = [];
      const params = [];
      if (userId) {
        clauses.push('a.user_id = ?');
        params.push(userId);
      }
      if (startDate) {
        clauses.push('a.business_date >= ?');
        params.push(startDate);
      }
      if (endDate) {
        clauses.push('a.business_date <= ?');
        params.push(endDate);
      }
      if (status && status !== 'ALL') {
        clauses.push('a.status = ?');
        params.push(status);
      }
      const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const [rows] = await getPool().query(
        `SELECT a.*, u.name AS player_name, u.email AS player_email, u.position AS player_position, u.status AS player_account_status
         FROM attendance_sessions a
         JOIN users u ON u.id = a.user_id
         ${where}
         ORDER BY a.arrival_time DESC`,
        params
      );
      return rows;
    }

    return mem.sessions
      .filter((s) => {
        if (userId && Number(s.user_id) !== Number(userId)) return false;
        if (startDate && s.business_date < startDate) return false;
        if (endDate && s.business_date > endDate) return false;
        if (status && status !== 'ALL' && s.status !== status) return false;
        return true;
      })
      .map((s) => {
        const u = mem.users.find((user) => Number(user.id) === Number(s.user_id));
        return {
          ...s,
          player_name: u?.name || 'Unknown Player',
          player_email: u?.email || '',
          player_position: u?.position || 'Player',
          player_account_status: u?.status || 'ACTIVE',
        };
      })
      .sort((a, b) => new Date(b.arrival_time) - new Date(a.arrival_time));
  },

  async correctSession(sessionId, { correctedBy, newStatus, newDepartureTime, reason }) {
    const existing = await this.getSessionById(sessionId);
    if (!existing) return null;

    const computedDuration =
      newStatus === 'COMPLETED' && newDepartureTime
        ? diffMinutes(existing.arrival_time, newDepartureTime)
        : existing.duration_minutes;

    if (isMysqlConnected()) {
      await getPool().query(
        `INSERT INTO attendance_corrections (session_id, corrected_by, previous_status, new_status, previous_departure_time, new_departure_time, reason)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          sessionId,
          correctedBy,
          existing.status,
          newStatus,
          existing.actual_departure_time,
          newDepartureTime || null,
          reason,
        ]
      );
      await getPool().query(
        `UPDATE attendance_sessions
         SET status = ?, actual_departure_time = ?, closure_reason = 'ADMIN_CORRECTION', duration_minutes = ?, is_corrected = 1
         WHERE id = ?`,
        [newStatus, newDepartureTime || null, computedDuration, sessionId]
      );
      return this.getSessionById(sessionId);
    }

    mem.corrections.unshift({
      id: mem.nextIds.corrections++,
      session_id: sessionId,
      corrected_by: correctedBy,
      previous_status: existing.status,
      new_status: newStatus,
      previous_departure_time: existing.actual_departure_time,
      new_departure_time: newDepartureTime || null,
      reason,
      created_at: new Date().toISOString(),
    });

    const idx = mem.sessions.findIndex((s) => Number(s.id) === Number(sessionId));
    mem.sessions[idx] = {
      ...existing,
      status: newStatus,
      actual_departure_time: newDepartureTime || null,
      closure_reason: 'ADMIN_CORRECTION',
      duration_minutes: computedDuration,
      is_corrected: 1,
      updated_at: new Date().toISOString(),
    };
    return mem.sessions[idx];
  },

  // --- NOTIFICATIONS ---
  async createNotification({ user_id = null, type, title, message, metadata_json = null }) {
    const nowIso = new Date().toISOString();
    if (isMysqlConnected()) {
      const [res] = await getPool().query(
        'INSERT INTO notifications (user_id, type, title, message, metadata_json, is_read) VALUES (?, ?, ?, ?, ?, 0)',
        [user_id, type, title, message, metadata_json ? JSON.stringify(metadata_json) : null]
      );
      const [rows] = await getPool().query('SELECT * FROM notifications WHERE id = ?', [res.insertId]);
      return rows[0];
    }
    const notif = {
      id: mem.nextIds.notifications++,
      user_id,
      type,
      title,
      message,
      metadata_json,
      is_read: 0,
      created_at: nowIso,
    };
    mem.notifications.unshift(notif);
    return notif;
  },

  async listNotificationsForUser(user) {
    if (isMysqlConnected()) {
      const [rows] = user.is_admin
        ? await getPool().query('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100')
        : await getPool().query(
            'SELECT * FROM notifications WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC LIMIT 100',
            [user.id]
          );
      return rows;
    }
    return mem.notifications
      .filter((n) => {
        if (user.is_admin) return true;
        return n.user_id === null || Number(n.user_id) === Number(user.id);
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 100);
  },

  async markNotificationRead(id, user) {
    if (isMysqlConnected()) {
      await getPool().query('UPDATE notifications SET is_read = 1 WHERE id = ?', [id]);
      return;
    }
    const n = mem.notifications.find((x) => Number(x.id) === Number(id));
    if (n && (user.is_admin || n.user_id === null || Number(n.user_id) === Number(user.id))) {
      n.is_read = 1;
    }
  },

  async markAllNotificationsRead(user) {
    if (isMysqlConnected()) {
      if (user.is_admin) {
        await getPool().query('UPDATE notifications SET is_read = 1');
      } else {
        await getPool().query('UPDATE notifications SET is_read = 1 WHERE user_id = ? OR user_id IS NULL', [user.id]);
      }
      return;
    }
    mem.notifications.forEach((n) => {
      if (user.is_admin || n.user_id === null || Number(n.user_id) === Number(user.id)) {
        n.is_read = 1;
      }
    });
  },

  // --- ANNOUNCEMENTS ---
  async listAnnouncements({ activeOnly = false } = {}) {
    if (isMysqlConnected()) {
      const sql = activeOnly
        ? 'SELECT * FROM announcements WHERE is_active = 1 ORDER BY created_at DESC'
        : 'SELECT * FROM announcements ORDER BY created_at DESC';
      const [rows] = await getPool().query(sql);
      return rows;
    }
    return mem.announcements
      .filter((a) => !activeOnly || Number(a.is_active) === 1)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  async createAnnouncement(data) {
    const nowIso = new Date().toISOString();
    if (isMysqlConnected()) {
      const [res] = await getPool().query(
        'INSERT INTO announcements (title, message, category, scheduled_for, is_active, created_by, updated_by) VALUES (?, ?, ?, ?, 1, ?, ?)',
        [data.title, data.message, data.category || 'GENERAL', data.scheduled_for || null, data.created_by, data.created_by]
      );
      const [rows] = await getPool().query('SELECT * FROM announcements WHERE id = ?', [res.insertId]);
      return rows[0];
    }
    const item = {
      id: mem.nextIds.announcements++,
      title: data.title,
      message: data.message,
      category: data.category || 'GENERAL',
      scheduled_for: data.scheduled_for || null,
      is_active: 1,
      created_by: data.created_by,
      updated_by: data.created_by,
      created_at: nowIso,
      updated_at: nowIso,
    };
    mem.announcements.unshift(item);
    return item;
  },

  async updateAnnouncement(id, updates) {
    const nowIso = new Date().toISOString();
    if (isMysqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM announcements WHERE id = ?', [id]);
      const current = rows[0];
      if (!current) return null;
      await getPool().query(
        'UPDATE announcements SET title = ?, message = ?, category = ?, scheduled_for = ?, is_active = ?, updated_by = ? WHERE id = ?',
        [
          updates.title ?? current.title,
          updates.message ?? current.message,
          updates.category ?? current.category,
          updates.scheduled_for !== undefined ? updates.scheduled_for : current.scheduled_for,
          updates.is_active !== undefined ? (updates.is_active ? 1 : 0) : current.is_active,
          updates.updated_by ?? current.updated_by,
          id,
        ]
      );
      const [updated] = await getPool().query('SELECT * FROM announcements WHERE id = ?', [id]);
      return updated[0];
    }
    const idx = mem.announcements.findIndex((a) => Number(a.id) === Number(id));
    if (idx === -1) return null;
    mem.announcements[idx] = {
      ...mem.announcements[idx],
      ...updates,
      is_active:
        updates.is_active !== undefined ? (updates.is_active ? 1 : 0) : mem.announcements[idx].is_active,
      updated_at: nowIso,
    };
    return mem.announcements[idx];
  },

  // --- AUDIT LOGS ---
  async createAuditLog(entry) {
    const nowIso = new Date().toISOString();
    if (isMysqlConnected()) {
      const [res] = await getPool().query(
        `INSERT INTO audit_logs (actor_id, actor_name, action, entity_type, entity_id, previous_value_json, new_value_json, reason)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          entry.actor_id || null,
          entry.actor_name,
          entry.action,
          entry.entity_type,
          entry.entity_id ? String(entry.entity_id) : null,
          entry.previous_value_json ? JSON.stringify(entry.previous_value_json) : null,
          entry.new_value_json ? JSON.stringify(entry.new_value_json) : null,
          entry.reason || null,
        ]
      );
      const [rows] = await getPool().query('SELECT * FROM audit_logs WHERE id = ?', [res.insertId]);
      return rows[0];
    }
    const log = {
      id: mem.nextIds.auditLogs++,
      actor_id: entry.actor_id || null,
      actor_name: entry.actor_name,
      action: entry.action,
      entity_type: entry.entity_type,
      entity_id: entry.entity_id ? String(entry.entity_id) : null,
      previous_value_json: entry.previous_value_json || null,
      new_value_json: entry.new_value_json || null,
      reason: entry.reason || null,
      created_at: nowIso,
    };
    mem.auditLogs.unshift(log);
    return log;
  },

  async listAuditLogs() {
    if (isMysqlConnected()) {
      const [rows] = await getPool().query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200');
      return rows;
    }
    return [...mem.auditLogs].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },
};
