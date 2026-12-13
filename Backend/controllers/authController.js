import bcrypt from 'bcryptjs';
import { store } from '../services/store.js';
import { signToken } from '../middleware/auth.js';
import { emitEvent } from '../config/socket.js';

export async function login(req, res) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = await store.getUserByEmail(String(email).trim());
    if (!user || user.status === 'REMOVED') {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(String(password), user.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    const { password_hash, ...safeUser } = user;

    return res.json({
      success: true,
      message: 'Signed in successfully.',
      data: {
        token,
        user: {
          ...safeUser,
          is_admin: Boolean(user.is_admin),
          is_player: Boolean(user.is_player),
        },
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Authentication failed: ' + err.message });
  }
}

export async function getMe(req, res) {
  const { password_hash, ...safeUser } = req.user;
  return res.json({
    success: true,
    message: 'Authenticated user retrieved.',
    data: {
      ...safeUser,
      is_admin: Boolean(req.user.is_admin),
      is_player: Boolean(req.user.is_player),
    },
  });
}

export async function validateInvitation(req, res) {
  const { token } = req.params;
  const invite = await store.getInvitationByToken(token);
  if (!invite) {
    return res.status(404).json({ success: false, message: 'Invitation token not found.' });
  }
  if (invite.status !== 'PENDING') {
    return res.status(400).json({ success: false, message: `This invitation has already been ${invite.status.toLowerCase()}.` });
  }
  if (new Date(invite.expires_at) < new Date()) {
    return res.status(400).json({ success: false, message: 'This invitation has expired.' });
  }
  return res.json({
    success: true,
    message: 'Invitation is valid.',
    data: {
      email: invite.email,
      name: invite.name,
      phone: invite.phone,
      position: invite.position,
      is_admin: Boolean(invite.is_admin),
    },
  });
}

export async function registerViaInvite(req, res) {
  try {
    const { token, name, phone, position, jersey_number, password } = req.body || {};
    if (!token || !password || String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Valid invitation token and a password of at least 6 characters are required.',
      });
    }

    const invite = await store.getInvitationByToken(String(token).trim());
    if (!invite || invite.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: 'Invalid or already used invitation token.' });
    }
    if (new Date(invite.expires_at) < new Date()) {
      return res.status(400).json({ success: false, message: 'Invitation token has expired.' });
    }

    const existing = await store.getUserByEmail(invite.email);
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const password_hash = await bcrypt.hash(String(password), 10);
    const createdUser = await store.createUser({
      name: name || invite.name,
      email: invite.email,
      phone: phone || invite.phone,
      position: position || invite.position || 'All-Rounder',
      jersey_number: jersey_number ? Number(jersey_number) : null,
      password_hash,
      is_admin: Boolean(invite.is_admin),
      is_player: true,
      status: 'ACTIVE',
      invited_by: invite.invited_by,
    });

    await store.markInvitationAccepted(invite.id);

    await store.createAuditLog({
      actor_id: createdUser.id,
      actor_name: createdUser.name,
      action: 'PLAYER_REGISTERED_INVITE',
      entity_type: 'users',
      entity_id: String(createdUser.id),
      previous_value_json: null,
      new_value_json: { email: createdUser.email, name: createdUser.name },
      reason: 'Completed registration via administrator invitation',
    });

    const notif = await store.createNotification({
      user_id: null,
      type: 'INVITATION',
      title: 'New Player Joined Team',
      message: `${createdUser.name} completed registration and joined the volleyball roster.`,
      metadata_json: { user_id: createdUser.id },
    });
    emitEvent('notification:new', notif, 'admins');
    emitEvent('dashboard:refresh', { reason: 'PLAYER_REGISTERED' });

    const authToken = signToken(createdUser);
    return res.status(201).json({
      success: true,
      message: 'Registration completed successfully.',
      data: { token: authToken, user: createdUser },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Registration failed: ' + err.message });
  }
}

export async function forgotPassword(req, res) {
  const { email } = req.body || {};
  if (!email) {
    return res.status(400).json({ success: false, message: 'Email address is required.' });
  }
  const user = await store.getUserByEmail(String(email).trim());
  if (!user) {
    // Do not leak email existence, except in dev preview return generic confirmation
    return res.json({
      success: true,
      message: 'If an account matches that email, password reset instructions have been issued.',
      data: {},
    });
  }
  const reset = await store.createPasswordReset(user.id);
  return res.json({
    success: true,
    message: 'Password reset token generated. Use the reset link or token to set a new password.',
    data: {
      // Returned for local/preview testing without external SMTP server
      previewResetToken: reset.token,
      expiresAt: reset.expires_at,
    },
  });
}

export async function resetPassword(req, res) {
  const { token, newPassword } = req.body || {};
  if (!token || !newPassword || String(newPassword).length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Reset token and a new password (min 6 characters) are required.',
    });
  }
  const reset = await store.getPasswordReset(String(token).trim());
  if (!reset || reset.used_at || new Date(reset.expires_at) < new Date()) {
    return res.status(400).json({ success: false, message: 'Invalid or expired password reset token.' });
  }
  const hash = await bcrypt.hash(String(newPassword), 10);
  await store.updateUser(reset.user_id, { password_hash: hash });
  await store.markPasswordResetUsed(reset.id);
  return res.json({
    success: true,
    message: 'Password has been reset successfully. You can now sign in.',
  });
}

export async function updateProfile(req, res) {
  const { name, phone, position, jersey_number } = req.body || {};
  const previous = {
    name: req.user.name,
    phone: req.user.phone,
    position: req.user.position,
    jersey_number: req.user.jersey_number,
  };
  const updated = await store.updateUser(req.user.id, {
    name: name !== undefined ? String(name).trim() : req.user.name,
    phone: phone !== undefined ? String(phone).trim() : req.user.phone,
    position: position !== undefined ? String(position).trim() : req.user.position,
    jersey_number: jersey_number !== undefined && jersey_number !== '' ? Number(jersey_number) : req.user.jersey_number,
  });

  await store.createAuditLog({
    actor_id: req.user.id,
    actor_name: req.user.name,
    action: 'PROFILE_UPDATED',
    entity_type: 'users',
    entity_id: String(req.user.id),
    previous_value_json: previous,
    new_value_json: {
      name: updated.name,
      phone: updated.phone,
      position: updated.position,
      jersey_number: updated.jersey_number,
    },
    reason: 'User updated personal profile details',
  });

  return res.json({
    success: true,
    message: 'Profile updated successfully.',
    data: updated,
  });
}
