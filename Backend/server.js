import http from 'http';
import dotenv from 'dotenv';
import { createBackendApp } from './app.js';
import { initSocket } from './config/socket.js';

dotenv.config();

const PORT = Number(process.env.PORT || 5000);

async function startStandaloneBackend() {
  const { app, allowedOrigins } = await createBackendApp();
  const httpServer = http.createServer(app);
  initSocket(httpServer, allowedOrigins);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Volleyball Attendance Backend listening on http://localhost:${PORT}`);
  });
}

startStandaloneBackend();
