import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

/** @type {React.Context} */
const AuthContext = createContext(null);

/**
 * AuthProvider — wraps the app and provides auth state.
 * @param {{ children: React.ReactNode }} props
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(false);

  /** Persist user & token */
  useEffect(() => {
    if (user && token) {
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', token);
    }
  }, [user, token]);

  /**
   * Login with email or university roll number & password.
   * @param {string} identifier
   * @param {string} password
   * @returns {Promise<void>}
   */
  const login = useCallback(async (identifier, password) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { identifier, password });
      setToken(data.data.token);
      setUser(data.data.user);
    } finally {
      setLoading(false);
    }
  }, []);

  /** Update cached user info after profile edits */
  const updateUser = useCallback((partial) => {
    setUser((prev) => (prev ? { ...prev, ...partial } : prev));
  }, []);

  /**
   * Register a new account.
   * @param {{ name: string, email: string, password: string, role: string }} payload
   * @returns {Promise<void>}
   */
  const register = useCallback(async (payload) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', payload);
      return data;
    } finally {
      setLoading(false);
    }
  }, []);

  /** Clear session */
  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user && !!token,
    role: user?.role || null,
    login,
    register,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** @returns {typeof value} */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
