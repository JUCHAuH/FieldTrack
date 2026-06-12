import React, { createContext, useState, useContext, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebaseConfig';
import { getCurrentUserData } from '../services/userManagementService';
import { loginUser, logoutUser } from '../services/userManagementService';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [rehydrated, setRehydrated] = useState(false);
  const [loading, setLoading] = useState(true);

  // Listener para cambios de autenticación de Firebase
  useEffect(() => {
    let mounted = true;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (mounted) {
          if (firebaseUser) {
            // Usuario autenticado - obtener datos de Firestore
            const userData = await getCurrentUserData(firebaseUser.uid);
            if (userData && mounted) {
              setUser({
                uid: firebaseUser.uid,
                ...userData,
              });
            }
          } else {
            // Usuario no autenticado
            if (mounted) setUser(null);
          }
        }
      } catch (error) {
        console.error('[AuthContext] Error checking auth state:', error);
        if (mounted) setUser(null);
      } finally {
        if (mounted) {
          setLoading(false);
          setRehydrated(true);
        }
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    try {
      setLoading(true);
      const userData = await loginUser(email, password);
      // El estado se actualiza automáticamente via onAuthStateChanged
      return userData;
    } catch (error) {
      console.error('[AuthContext] Login error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      setLoading(true);
      await logoutUser();
      // El estado se actualiza automáticamente via onAuthStateChanged
    } catch (error) {
      console.error('[AuthContext] Logout error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        rehydrated,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
};
