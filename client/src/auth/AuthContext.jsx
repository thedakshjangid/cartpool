import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { setUnauthorizedHandler, tokenStore } from '../api/http';
import { safeReturnPath } from '../lib/returnPath';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (tokenStore.get() ? 'checking' : 'anonymous'));
  const navigate = useNavigate();
  const location = useLocation();
  const locationRef = useRef(location);
  const redirecting = useRef(false);

  useEffect(() => {
    locationRef.current = location;
  }, [location]);

  // Restore the session on first load.
  useEffect(() => {
    if (!tokenStore.get()) return;
    let cancelled = false;
    api.me()
      .then((me) => {
        if (cancelled) return;
        setUser(me);
        setStatus('authenticated');
      })
      .catch(() => {
        if (cancelled) return;
        tokenStore.clear();
        setStatus('anonymous');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // A 401 anywhere clears the session and redirects to login exactly once,
  // remembering where the user was (including /join/:code).
  useEffect(() => {
    setUnauthorizedHandler((error) => {
      setUser(null);
      setStatus('anonymous');
      if (redirecting.current) return;
      redirecting.current = true;
      const { pathname, search } = locationRef.current;
      const next = safeReturnPath(pathname + search, '/');
      const reason = error?.code === 'TOKEN_EXPIRED' ? 'expired' : 'signin';
      navigate(`/login?next=${encodeURIComponent(next)}&reason=${reason}`, { replace: true });
    });
    return () => setUnauthorizedHandler(null);
  }, [navigate]);

  const finishAuth = useCallback(({ token, user: nextUser }) => {
    tokenStore.set(token);
    redirecting.current = false;
    setUser(nextUser);
    setStatus('authenticated');
  }, []);

  const login = useCallback(async (credentials) => finishAuth(await api.login(credentials)), [finishAuth]);
  const register = useCallback(async (details) => finishAuth(await api.register(details)), [finishAuth]);
  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setStatus('anonymous');
    navigate('/login', { replace: true });
  }, [navigate]);

  const value = useMemo(() => ({ user, status, login, register, logout }), [user, status, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
