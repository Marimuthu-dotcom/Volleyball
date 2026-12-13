import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService.js';
import { setAuthToken, setOnUnauthorized } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [activeView, setActiveView] = useState('player');
  const [loading, setLoading] = useState(false);
  const [backendStatus, setBackendStatus] = useState({ checked: false, online: true, storageMode: 'unknown' });

  const logout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    setActiveView('player');
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => {
      logout();
    });
  }, [logout]);

  const checkHealth = useCallback(async () => {
    try {
      const res = await authService.healthCheck();
      setBackendStatus({
        checked: true,
        online: true,
        storageMode: res.data?.database?.mode || 'memory-fallback',
        demoSeeded: Boolean(res.data?.demoSeeded),
      });
    } catch {
      setBackendStatus({ checked: true, online: false, storageMode: 'offline', demoSeeded: false });
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  const applySession = useCallback((newToken, nextUser) => {
    setAuthToken(newToken);
    setToken(newToken);
    setUser(nextUser);
    setActiveView(nextUser.is_admin ? 'admin' : 'player');
  }, []);

  const login = useCallback(
    async (email, password) => {
      setLoading(true);
      try {
        const res = await authService.login(email, password);
        applySession(res.data.token, res.data.user);
        return res.data.user;
      } finally {
        setLoading(false);
      }
    },
    [applySession]
  );

  const refreshMe = useCallback(async () => {
    if (!token) return null;
    const res = await authService.getMe();
    setUser(res.data);
    return res.data;
  }, [token]);

  const switchView = useCallback(
    (targetView) => {
      if (!user) return;
      if (targetView === 'admin' && !user.is_admin) return;
      if (targetView === 'player' && !user.is_player) return;
      setActiveView(targetView);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        activeView,
        loading,
        backendStatus,
        checkHealth,
        login,
        logout,
        applySession,
        refreshMe,
        switchView,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
