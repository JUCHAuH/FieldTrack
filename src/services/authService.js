import { loginUser, logoutUser, getCurrentUserData } from './userManagementService';

/**
 * Authentication Service
 * Abstrae Firebase Authentication y proporciona interfaz simple
 */
const authService = {
  /**
   * Login con email y contraseña usando Firebase
   */
  async login(email, password) {
    try {
      const userData = await loginUser(email, password);
      return userData;
    } catch (error) {
      console.error('[AuthService] Login error:', error);
      throw error;
    }
  },

  /**
   * Logout
   */
  async logout() {
    try {
      await logoutUser();
      return true;
    } catch (error) {
      console.error('[AuthService] Logout error:', error);
      throw error;
    }
  },

  /**
   * Obtener datos del usuario actual
   */
  async getCurrentUser(uid) {
    try {
      const userData = await getCurrentUserData(uid);
      return userData;
    } catch (error) {
      console.error('[AuthService] Get current user error:', error);
      return null;
    }
  },
};

export default authService;

// Exports nombrados para compatibilidad
export const login = (email, password) => authService.login(email, password);
export const logout = () => authService.logout();
export const getCurrentUser = (uid) => authService.getCurrentUser(uid);
