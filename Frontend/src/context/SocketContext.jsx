import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext.jsx';
import { notificationsService } from '../services/notificationsService.js';
import { useToast } from './ToastContext.jsx';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, user, activeView, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const socketRef = useRef(null);

  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [refreshTick, setRefreshTick] = useState(0);

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      return;
    }
    try {
      const res = await notificationsService.list();
      setNotifications(res.data || []);
    } catch {
      // Ignore silent background load error; page components show explicit errors
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setConnected(false);
      return;
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_BASE_URL || undefined;
    const socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join:role', { view: activeView });
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('notification:new', (notif) => {
      if (!notif) return;
      setNotifications((prev) => {
        if (prev.some((n) => Number(n.id) === Number(notif.id))) return prev;
        return [notif, ...prev];
      });
      if (notif.title) {
        const toastType =
          notif.type === 'LOCATION_MISMATCH' || notif.type === 'GPS_FAILURE'
            ? 'error'
            : notif.type === 'AUTO_EXPIRED' || notif.type === 'EXPIRY_REMINDER'
            ? 'warning'
            : 'info';
        showToast(notif.message, toastType, notif.title);
      }
    });

    const triggerRefresh = () => {
      setRefreshTick((t) => t + 1);
    };

    socket.on('dashboard:refresh', triggerRefresh);
    socket.on('attendance:arrived', triggerRefresh);
    socket.on('attendance:departed', triggerRefresh);
    socket.on('attendance:auto_expired', triggerRefresh);
    socket.on('ground:updated', triggerRefresh);
    socket.on('settings:updated', triggerRefresh);
    socket.on('announcement:created', triggerRefresh);
    socket.on('announcement:updated', triggerRefresh);

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [isAuthenticated, token, showToast]);

  useEffect(() => {
    if (socketRef.current && connected) {
      socketRef.current.emit('join:role', { view: activeView });
    }
  }, [activeView, connected]);

  const markAsRead = useCallback(async (id) => {
    setNotifications((prev) =>
      prev.map((n) => (Number(n.id) === Number(id) ? { ...n, is_read: 1 } : n))
    );
    try {
      await notificationsService.markRead(id);
    } catch {
      // ignore
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    try {
      await notificationsService.markAllRead();
    } catch {
      // ignore
    }
  }, []);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <SocketContext.Provider
      value={{
        socket: socketRef.current,
        connected,
        notifications,
        unreadCount,
        refreshTick,
        loadNotifications,
        markAsRead,
        markAllAsRead,
        user,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
