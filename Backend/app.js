import express from 'express';
import cors from 'cors';
import { getDatabaseStatus, initDatabasePool } from './config/database.js';
import { startExpiryScheduler } from './services/expiryScheduler.js';
import { store } from './services/store.js';

import authRoutes from './routes/authRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import playersRoutes from './routes/playersRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import notificationsRoutes from './routes/notificationsRoutes.js';

export function getAllowedOrigins() {
  const defaults = [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5173',
  ];
  if (process.env.APP_URL) defaults.push(process.env.APP_URL);
  if (process.env.CORS_ORIGIN) {
    process.env.CORS_ORIGIN.split(',').forEach((o) => defaults.push(o.trim()));
  }
  return [...new Set(defaults.filter(Boolean))];
}

export async function createBackendApp() {
  const app = express();
  const allowedOrigins = getAllowedOrigins();

  await initDatabasePool();
  startExpiryScheduler();

  app.set('trust proxy', 1);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.run.app')) {
          return callback(null, true);
        }
        return callback(null, true);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (req, res) => {
    res.json({
      success: true,
      message: 'Volleyball Attendance API is healthy.',
      data: {
        database: getDatabaseStatus(),
        demoSeeded: store.isDemoSeeded(),
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/players', playersRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api', settingsRoutes);
  app.use('/api', notificationsRoutes);

  app.use('/api', (req, res) => {
    res.status(404).json({
      success: false,
      message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
    });
  });

  app.use((err, req, res, next) => {
    console.error('Unhandled backend error:', err);
    res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Internal server error.',
    });
  });

  return { app, allowedOrigins };
}
