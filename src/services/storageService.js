import AsyncStorage from '@react-native-async-storage/async-storage';

const storage = {
  async set(key, value) {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('[storage] set error', e);
    }
  },

  async get(key) {
    try {
      const raw = await AsyncStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn('[storage] get error', e);
      return null;
    }
  },

  async remove(key) {
    try {
      await AsyncStorage.removeItem(key);
    } catch (e) {
      console.warn('[storage] remove error', e);
    }
  },
};

export default storage;
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  USER:    '@fieldtrack/user',
  SESSION: '@fieldtrack/session',
  HISTORY: '@fieldtrack/history',
  COORDS:  '@fieldtrack/coords',
};

// ── User ──────────────────────────────────────────────
export const saveUser = async (user) =>
  AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));

export const getUser = async () => {
  const raw = await AsyncStorage.getItem(KEYS.USER);
  return raw ? JSON.parse(raw) : null;
};

export const clearUser = async () => AsyncStorage.removeItem(KEYS.USER);

// ── Active session (current shift) ────────────────────
export const saveSession = async (session) =>
  AsyncStorage.setItem(KEYS.SESSION, JSON.stringify(session));

export const getSession = async () => {
  const raw = await AsyncStorage.getItem(KEYS.SESSION);
  return raw ? JSON.parse(raw) : null;
};

export const clearSession = async () => AsyncStorage.removeItem(KEYS.SESSION);

// ── History (completed shifts) ────────────────────────
export const addHistoryRecord = async (record) => {
  const raw = await AsyncStorage.getItem(KEYS.HISTORY);
  const history = raw ? JSON.parse(raw) : [];
  history.unshift(record);
  await AsyncStorage.setItem(KEYS.HISTORY, JSON.stringify(history));
};

export const getHistory = async () => {
  const raw = await AsyncStorage.getItem(KEYS.HISTORY);
  return raw ? JSON.parse(raw) : [];
};

// ── GPS coordinates buffer ─────────────────────────────
export const appendCoord = async (coord) => {
  const raw = await AsyncStorage.getItem(KEYS.COORDS);
  const coords = raw ? JSON.parse(raw) : [];
  coords.push(coord);
  await AsyncStorage.setItem(KEYS.COORDS, JSON.stringify(coords));
};

export const getCoords = async () => {
  const raw = await AsyncStorage.getItem(KEYS.COORDS);
  return raw ? JSON.parse(raw) : [];
};

export const clearCoords = async () => AsyncStorage.removeItem(KEYS.COORDS);
