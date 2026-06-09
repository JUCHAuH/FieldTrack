import React, { createContext, useState, useContext, useEffect } from 'react';
import storage from '../services/storageService';

const AuthContext = createContext();
const STORAGE_KEY = 'FT_user';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [rehydrated, setRehydrated] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const stored = await storage.get(STORAGE_KEY);
        if (mounted && stored) setUser(stored);
      } catch (e) {
        console.warn('[Auth] rehydrate error', e);
      } finally {
        if (mounted) setRehydrated(true);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const login = async (userData) => {
    setUser(userData);
    try {
      await storage.set(STORAGE_KEY, userData);
    } catch (e) {
      console.warn('[Auth] persist user', e);
    }
  };

  const logout = async () => {
    setUser(null);
    try {
      await storage.remove(STORAGE_KEY);
    } catch (e) {
      console.warn('[Auth] remove user', e);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, rehydrated }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
