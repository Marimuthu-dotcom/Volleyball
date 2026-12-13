import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { store } from '../services/store.js';

const RUNTIME_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

export function getJwtSecret() {
  return process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0
    ? process.env.JWT_SECRET.trim()
    : RUNTIME_FALLBACK_SECRET;
}

export function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      is_admin: Boolean(user.is_admin),
      is_player: Boolean(user.is_player),
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in.',
      });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await store.getUserById(decoded.id);
    if (!user || user.status === 'REMOVED') {
      return res.status(401).json({
        success: false,
        message: 'Account not found or no longer active.',
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Session expired or invalid token. Please sign in again.',
    });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user?.is_admin) {
    return res.status(403).json({
      success: false,
      message: 'Administrator permission required to access this resource.',
    });
  }
  next();
}

export function requireActivePlayer(req, res, next) {
  if (!req.user?.is_player) {
    return res.status(403).json({
      success: false,
      message: 'Player permission required to record attendance.',
    });
  }
  if (req.user.status !== 'ACTIVE') {
    return res.status(403).json({
      success: false,
      message: 'Your account is currently deactivated. Contact an administrator to reactivate membership.',
    });
  }
  next();
}
