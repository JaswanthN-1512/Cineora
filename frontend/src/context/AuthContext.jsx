import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiClient, TOKEN_STORAGE_KEYS } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const saveTokens = useCallback((accessToken, refreshToken) => {
    try {
      localStorage.setItem(TOKEN_STORAGE_KEYS.ACCESS, accessToken);
      localStorage.setItem(TOKEN_STORAGE_KEYS.REFRESH, refreshToken);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const clearTokens = useCallback(() => {
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEYS.ACCESS);
      localStorage.removeItem(TOKEN_STORAGE_KEYS.REFRESH);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const loadCurrentUser = useCallback(async () => {
    let token = null;
    try {
      token = localStorage.getItem(TOKEN_STORAGE_KEYS.ACCESS);
    } catch {
      token = null;
    }

    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await apiClient.get('/auth/me');
      setUser(data);
    } catch {
      clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [clearTokens]);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const login = async (credentials) => {
    const { data } = await apiClient.post('/auth/login', credentials);
    saveTokens(data.access_token, data.refresh_token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await apiClient.post('/auth/register', payload);
    saveTokens(data.access_token, data.refresh_token);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Proceed with local token cleanup even if request fails
    } finally {
      clearTokens();
      setUser(null);
    }
  };

  const updateProfile = async (payload) => {
    const { data } = await apiClient.put('/auth/profile', payload);
    setUser(data);
    return data;
  };

  const changePassword = async (payload) => {
    const { data } = await apiClient.post('/auth/change-password', payload);
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        updateProfile,
        changePassword,
        refreshUser: loadCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
