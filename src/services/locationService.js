import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import storage from './storageService';
import { saveLocation } from './firebaseService';
import { auth } from './firebaseConfig';

const BACKGROUND_TASK_NAME = 'BACKGROUND_LOCATION_TRACKING';
const LOCATION_QUEUE_KEY = 'FT_location_queue';
const LAST_SEND_KEY = 'FT_last_location_send';
const BATCH_SIZE = 5;
const BATCH_INTERVAL = 300000; // 5 minutos

const defaultOptions = {
  accuracy: Location.Accuracy.Balanced,
  timeInterval: 30000,   // 30 segundos
  distanceInterval: 10,  // metros
};

const backgroundOptions = {
  accuracy: Location.Accuracy.Reduced,
  timeInterval: 120000,  // 2 minutos
  distanceInterval: 100, // 100 metros mínimo
  mayShowUserSettingsDialog: false,
};

// ─── Obligatorio al nivel raíz del módulo ──────────────────────────────────────
// Expo exige que defineTask se llame antes de cualquier código async,
// fuera de funciones. Si se define adentro, el tracking en segundo plano
// falla silenciosamente cuando el SO suspende la app.
TaskManager.defineTask(BACKGROUND_TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.warn('[location] background task error', error);
    return;
  }
  if (data?.locations?.length > 0) {
    for (const loc of data.locations) {
      await locationService._addToQueue(loc);
    }
  }
});

let watchSubscription = null;
let lastLocation = null;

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

  async requestBackgroundPermissions() {
    try {
      const { status } = await Location.requestBackgroundPermissionsAsync();
      if (status !== 'granted') {
        console.warn('[location] background permission denied');
        return false;
      }
      return true;
    } catch (e) {
      console.warn('[location] background permission error', e);
      return false;
    }
  },

  async getLastLocation() {
    try {
      const loc = await Location.getLastKnownPositionAsync();
      if (loc) lastLocation = loc;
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
      if (watchSubscription) {
        await watchSubscription.remove();
        watchSubscription = null;
      }

      watchSubscription = await Location.watchPositionAsync(
        {
          accuracy: opts.accuracy,
          timeInterval: opts.timeInterval,
          distanceInterval: opts.distanceInterval,
        },
        async (loc) => {
          lastLocation = loc;
          try {
            if (auth.currentUser) {
              await this._saveLocationToFirebase(auth.currentUser.uid, loc);
            }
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

  async _saveLocationToFirebase(userId, location) {
    try {
      const { latitude, longitude, accuracy } = location.coords;
      await saveLocation(userId, latitude, longitude, accuracy);
    } catch (e) {
      console.warn('[location] firebase save error', e);
    }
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

      if (queue.length >= BATCH_SIZE) {
        await this._sendLocationBatch(queue, auth.currentUser?.uid);
        await storage.set(LOCATION_QUEUE_KEY, []);
        await storage.set(LAST_SEND_KEY, Date.now());
      } else {
        await storage.set(LOCATION_QUEUE_KEY, queue);
      }
    } catch (e) {
      console.warn('[location] queue error', e);
    }
  },

  async _sendLocationBatch(batch, userId) {
    if (!userId) {
      console.warn('[location] no userId for batch send');
      return;
    }
    for (const point of batch) {
      try {
        await saveLocation(userId, point.lat, point.lng, point.accuracy);
      } catch (e) {
        console.warn('[location] failed to save point', e);
      }
    }
    console.log(`[location] ✓ batch sent: ${batch.length} points`);
  },

  async startBackgroundLocationTracking() {
    const fgOk = await this.requestPermissions();
    if (!fgOk) return { success: false, message: 'permission_denied' };

    const bgOk = await this.requestBackgroundPermissions();
    if (!bgOk) return { success: false, message: 'background_permission_denied' };

    try {
      await Location.startLocationUpdatesAsync(BACKGROUND_TASK_NAME, backgroundOptions);
      console.log('[location] ✓ background tracking started');
      return { success: true };
    } catch (e) {
      console.warn('[location] startBackground error', e);
      return { success: false, message: e.message };
    }
  },

  async stopBackgroundLocationTracking() {
    try {
      const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_TASK_NAME);
      if (isRegistered) {
        await Location.stopLocationUpdatesAsync(BACKGROUND_TASK_NAME);
      }
      console.log('[location] ✓ background tracking stopped');
      return true;
    } catch (e) {
      console.warn('[location] stopBackground error', e);
      return false;
    }
  },

  async flushPendingLocations() {
    try {
      const queue = (await storage.get(LOCATION_QUEUE_KEY)) || [];
      if (queue.length > 0 && auth.currentUser) {
        await this._sendLocationBatch(queue, auth.currentUser.uid);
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

export const requestPermissions = locationService.requestPermissions.bind(locationService);
export const startTracking = locationService.startLocationUpdates.bind(locationService);
export const stopTracking = locationService.stopLocationUpdates.bind(locationService);
