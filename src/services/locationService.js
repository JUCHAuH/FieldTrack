import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import storage from './storageService';

let watchSubscription = null;
let lastLocation = null;

const BACKGROUND_TASK_NAME = 'BACKGROUND_LOCATION_TRACKING';
const LOCATION_QUEUE_KEY = 'FT_location_queue';
const LAST_SEND_KEY = 'FT_last_location_send';
const BATCH_SIZE = 15; // batch after 15 points
const BATCH_INTERVAL = 600000; // batch after 10 minutes

const defaultOptions = {
  accuracy: Location.Accuracy.Balanced,
  timeInterval: 30000, // 30 seconds
  distanceInterval: 10, // meters
};

const backgroundOptions = {
  accuracy: Location.Accuracy.Reduced, // conservador
  timeInterval: 120000, // 120 seconds (2 minutos)
  distanceInterval: 100, // 100 metros mínimo
  mayShowUserSettingsDialog: false,
};

const locationService = {
  async requestPermissions() {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.warn('[location] foreground permission denied');
        return false;
      }
      return true;
    } catch (e) {
      console.warn('[location] permission error', e);
      return false;
    }
  },

  async getLastLocation() {
    try {
      const loc = await Location.getLastKnownPositionAsync();
      if (loc) {
        lastLocation = loc;
      }
      return lastLocation;
    } catch (e) {
      console.warn('[location] getLastLocation error', e);
      return null;
    }
  },

  async startLocationUpdates({ onLocation, options } = {}) {
    const opts = { ...defaultOptions, ...(options || {}) };

    const ok = await this.requestPermissions();
    if (!ok) return { success: false, message: 'permission_denied' };

    try {
      // stop existing
      if (watchSubscription) {
        await watchSubscription.remove();
        watchSubscription = null;
      }

      watchSubscription = await Location.watchPositionAsync(
        { accuracy: opts.accuracy, timeInterval: opts.timeInterval, distanceInterval: opts.distanceInterval },
        (loc) => {
          lastLocation = loc;
          try {
            if (typeof onLocation === 'function') onLocation(loc);
          } catch (e) {
            console.warn('[location] onLocation callback error', e);
          }
        }
      );

      return { success: true };
    } catch (e) {
      console.warn('[location] start error', e);
      return { success: false, message: e.message };
    }
  },

  async stopLocationUpdates() {
    try {
      if (watchSubscription) {
        await watchSubscription.remove();
        watchSubscription = null;
      }
      return true;
    } catch (e) {
      console.warn('[location] stop error', e);
      return false;
    }
  },

  _getRaw() {
    return lastLocation;
  },

  async _addToQueue(location) {
    try {
      const queue = (await storage.get(LOCATION_QUEUE_KEY)) || [];
      queue.push({
        lat: location.coords.latitude,
        lng: location.coords.longitude,
        accuracy: location.coords.accuracy,
        timestamp: location.timestamp,
      });

      // check if should batch send
      const shouldSend = queue.length >= BATCH_SIZE;
      if (shouldSend) {
        await this._sendLocationBatch(queue);
        await storage.set(LOCATION_QUEUE_KEY, []);
        await storage.set(LAST_SEND_KEY, Date.now());
      } else {
        await storage.set(LOCATION_QUEUE_KEY, queue);
      }
    } catch (e) {
      console.warn('[location] queue error', e);
    }
  },

  async _sendLocationBatch(batch) {
    // TODO: replace with Firebase endpoint
    try {
      console.log(`[location] batch send: ${batch.length} points`);
      // mock: just log for now
      // await fetch('backend/location/batch', { method: 'POST', body: JSON.stringify(batch) })
    } catch (e) {
      console.warn('[location] batch send error', e);
    }
  },

  async startBackgroundLocationTracking({ onBatchSend } = {}) {
    const ok = await this.requestPermissions();
    if (!ok) return { success: false, message: 'permission_denied' };

    try {
      // register background task
      TaskManager.defineTask(BACKGROUND_TASK_NAME, async ({ data, error }) => {
        if (error) {
          console.warn('[location] task error', error);
          return;
        }
        if (data) {
          const { locations } = data;
          if (locations && locations.length > 0) {
            for (const loc of locations) {
              await this._addToQueue(loc);
            }
          }
        }
      });

      // start background location updates
      await Location.startLocationUpdatesAsync(BACKGROUND_TASK_NAME, backgroundOptions);
      console.log('[location] background tracking started');
      return { success: true };
    } catch (e) {
      console.warn('[location] startBackground error', e);
      return { success: false, message: e.message };
    }
  },

  async stopBackgroundLocationTracking() {
    try {
      const isTaskDefined = await TaskManager.isTaskRegisteredAsync(BACKGROUND_TASK_NAME);
      if (isTaskDefined) {
        await Location.stopLocationUpdatesAsync(BACKGROUND_TASK_NAME);
      }
      console.log('[location] background tracking stopped');
      return true;
    } catch (e) {
      console.warn('[location] stopBackground error', e);
      return false;
    }
  },

  async flushPendingLocations() {
    try {
      const queue = (await storage.get(LOCATION_QUEUE_KEY)) || [];
      if (queue.length > 0) {
        await this._sendLocationBatch(queue);
        await storage.set(LOCATION_QUEUE_KEY, []);
      }
      return queue.length;
    } catch (e) {
      console.warn('[location] flush error', e);
      return 0;
    }
  },
};

export default locationService;
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { appendCoord } from './storageService';

const TASK_NAME = 'fieldtrack-location';
const INTERVAL_MS = 30000; // 30 seconds

// ── Background task — runs even when app is minimized ─
TaskManager.defineTask(TASK_NAME, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  const { latitude, longitude, accuracy } = data.locations[0].coords;
  await appendCoord({ lat: latitude, lng: longitude, accuracy, ts: Date.now() });
});

// ── Permissions ───────────────────────────────────────
export const requestPermissions = async () => {
  const { status: fg } = await Location.requestForegroundPermissionsAsync();
  if (fg !== 'granted') return false;
  const { status: bg } = await Location.requestBackgroundPermissionsAsync();
  return bg === 'granted';
};

export const hasPermissions = async () => {
  const { status: fg } = await Location.getForegroundPermissionsAsync();
  if (fg !== 'granted') return false;
  const { status: bg } = await Location.getBackgroundPermissionsAsync();
  return bg === 'granted';
};

// ── Tracking ──────────────────────────────────────────
export const startTracking = async () => {
  const already = await Location.hasStartedLocationUpdatesAsync(TASK_NAME).catch(() => false);
  if (already) return;

  await Location.startLocationUpdatesAsync(TASK_NAME, {
    accuracy: Location.Accuracy.Balanced,
    timeInterval: INTERVAL_MS,
    distanceInterval: 20,          // also update if moved 20m
    showsBackgroundLocationIndicator: false,
    foregroundService: {
      notificationTitle: 'Registro activo',
      notificationBody: 'Tu jornada está en curso.',
      notificationColor: '#3a3adf',
    },
  });
};

export const stopTracking = async () => {
  const running = await Location.hasStartedLocationUpdatesAsync(TASK_NAME).catch(() => false);
  if (running) await Location.stopLocationUpdatesAsync(TASK_NAME);
};

// ── One-shot current position ─────────────────────────
export const getCurrentPosition = async () => {
  const { coords } = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  return { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy };
};
