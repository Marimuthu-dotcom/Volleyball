import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../middleware/auth.js';

let ioInstance = null;

export function initSocket(httpServer, allowedOrigins) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next();
    }
    try {
      const decoded = jwt.verify(token, getJwtSecret());
      socket.user = decoded;
    } catch {
      // Allow connection as guest for public/health or ignore invalid token
    }
    next();
  });

  ioInstance.on('connection', (socket) => {
    if (socket.user?.id) {
      socket.join(`user:${socket.user.id}`);
      if (socket.user.is_admin) {
        socket.join('admins');
      }
    }

    socket.on('join:role', (payload) => {
      if (socket.user?.id) {
        socket.join(`user:${socket.user.id}`);
        if (payload?.view === 'admin' && socket.user.is_admin) {
          socket.join('admins');
        }
      }
    });
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}

export function emitEvent(eventName, payload, room = null) {
  if (!ioInstance) return;
  if (room) {
    ioInstance.to(room).emit(eventName, payload);
  } else {
    ioInstance.emit(eventName, payload);
  }
}
