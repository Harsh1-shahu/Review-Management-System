import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ROLES, getSession, setSession, clearSession } from '../utils/session';

const AuthContext = createContext(null);

const readAll = () => Object.fromEntries(ROLES.map((r) => [r, getSession(r)]));

export function AuthProvider({ children }) {
  const [sessions, setSessions] = useState(readAll);

  const login = useCallback((role, token, user) => {
    const s = { token, user };
    setSession(role, s);
    setSessions((prev) => ({ ...prev, [role]: s }));
  }, []);

  const logout = useCallback((role) => {
    clearSession(role);
    setSessions((prev) => ({ ...prev, [role]: null }));
  }, []);

  const updateUser = useCallback((role, patch) => {
    setSessions((prev) => {
      const current = prev[role];
      if (!current) return prev;
      const next = { ...current, user: { ...current.user, ...patch } };
      setSession(role, next);
      return { ...prev, [role]: next };
    });
  }, []);

  // Axios interceptor tells us when a token was rejected (expired / invalid).
  useEffect(() => {
    const onUnauthorized = (e) => {
      const role = e.detail?.role;
      if (role) setSessions((prev) => ({ ...prev, [role]: null }));
    };
    // Keep tabs in sync (logout in one tab logs out the others)
    const onStorage = () => setSessions(readAll());
    window.addEventListener('auth:unauthorized', onUnauthorized);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('auth:unauthorized', onUnauthorized);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const value = useMemo(
    () => ({ sessions, login, logout, updateUser }),
    [sessions, login, logout, updateUser]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

// Convenience: the signed-in user + helpers for one role.
export function useRoleSession(role) {
  const { sessions, logout, updateUser } = useAuth();
  const s = sessions[role];
  return {
    user: s?.user || null,
    token: s?.token || null,
    logout: () => logout(role),
    updateUser: (patch) => updateUser(role, patch),
  };
}
