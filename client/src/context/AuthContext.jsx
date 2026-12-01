import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

export const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem('user');
    return null;
  }
}

function extractErrorMessage(err, fallback) {
  const msg = err.response?.data?.message;
  if (Array.isArray(msg)) {
    return msg.join(', ');
  }
  if (typeof msg === 'string' && msg.trim()) {
    return msg;
  }
  return err.message || fallback;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [user, setUser] = useState(() => readStoredUser());
  const [loading, setLoading] = useState(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = readStoredUser();
    return Boolean(storedToken) && !(storedUser && (storedUser.id || storedUser.email));
  });

  const isAuthenticated = Boolean(token);

  const persistSession = useCallback((jwtToken, userData) => {
    if (jwtToken) {
      localStorage.setItem('token', jwtToken);
      setToken(jwtToken);
    } else {
      localStorage.removeItem('token');
      setToken(null);
    }

    if (userData) {
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
    } else {
      localStorage.removeItem('user');
      setUser(null);
    }

    setLoading(false);
    window.dispatchEvent(new Event('auth-changed'));
  }, []);

  useEffect(() => {
    if (!token) return;
    if (user && (user.id || user.email)) return;

    let isCancelled = false;

    axios
      .get(`${API_BASE_URL}/auth/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((res) => {
        if (!isCancelled && res.data) {
          localStorage.setItem('user', JSON.stringify(res.data));
          setUser(res.data);
          window.dispatchEvent(new Event('auth-changed'));
        }
      })
      .catch((err) => {
        if (!isCancelled && err.response?.status === 401) {
          persistSession(null, null);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [token, user, persistSession]);

  const login = useCallback(
    async (email, password) => {
      try {
        const res = await axios.post(`${API_BASE_URL}/auth/login`, {
          email,
          password,
        });
        const jwtToken = res.data?.access_token || res.data?.token;
        if (!jwtToken) {
          throw new Error('Authentication succeeded but no token was returned.');
        }

        let userData = res.data?.user || null;
        if (!userData) {
          try {
            const profileRes = await axios.get(`${API_BASE_URL}/auth/profile`, {
              headers: { Authorization: `Bearer ${jwtToken}` },
            });
            userData = profileRes.data || null;
          } catch {
            userData = { email };
          }
        }

        persistSession(jwtToken, userData);
        return { token: jwtToken, user: userData };
      } catch (err) {
        throw new Error(extractErrorMessage(err, 'Invalid email or password.'));
      }
    },
    [persistSession]
  );

  const register = useCallback(
    async (name, email, password, role) => {
      try {
        const payload = { name, email, password };
        if (role === 'PATRON' || role === 'LIBRARIAN') {
          payload.role = role;
        }

        const res = await axios.post(`${API_BASE_URL}/auth/register`, payload);
        const jwtToken = res.data?.access_token || res.data?.token;
        if (!jwtToken) {
          throw new Error('Registration succeeded but no token was returned.');
        }

        let userData = res.data?.user || null;
        if (!userData) {
          try {
            const profileRes = await axios.get(`${API_BASE_URL}/auth/profile`, {
              headers: { Authorization: `Bearer ${jwtToken}` },
            });
            userData = profileRes.data || null;
          } catch {
            userData = { name, email };
          }
        }

        persistSession(jwtToken, userData);
        return { token: jwtToken, user: userData };
      } catch (err) {
        throw new Error(extractErrorMessage(err, 'Unable to complete registration.'));
      }
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    persistSession(null, null);
  }, [persistSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
