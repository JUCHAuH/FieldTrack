import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  Timestamp,
  onSnapshot,
  deleteDoc,
  doc,
  limit,
} from 'firebase/firestore';
import { db } from './firebaseConfig';
import { localDateStr } from '../utils/date';

/**
 * Guardar ubicación de empleado en Firestore
 */
export const saveLocation = async (userId, latitude, longitude, accuracy) => {
  try {
    const locationsRef = collection(db, 'locations');
    const docRef = await addDoc(locationsRef, {
      userId,
      latitude,
      longitude,
      accuracy,
      timestamp: Timestamp.now(),
      date: localDateStr(), // YYYY-MM-DD para queries sin índice compuesto
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving location:', error);
    throw error;
  }
};

/**
 * Obtener últimas ubicaciones de un empleado (de hoy).
 * Evita orderBy + where en campos distintos (requeriría índice compuesto):
 * filtra por userId + date y ordena/limita en cliente.
 */
export const getEmployeeLocations = async (userId, limitCount = 50) => {
  try {
    const q = query(
      collection(db, 'locations'),
      where('userId', '==', userId),
      where('date', '==', localDateStr())
    );
    const querySnapshot = await getDocs(q);
    const locations = [];
    querySnapshot.forEach((doc) => {
      locations.push({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp.toDate(),
      });
    });
    locations.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    return locations.slice(0, limitCount);
  } catch (error) {
    console.error('Error getting employee locations:', error);
    return [];
  }
};

/**
 * Listener en tiempo real para la última ubicación de un empleado (hoy).
 * Útil para el mapa en admin.
 *
 * Nota: usa dos filtros de igualdad (userId + date) en vez de
 * where + orderBy sobre campos distintos, lo que requeriría un índice
 * compuesto que no existe — eso hacía que onSnapshot fallara en
 * silencio (sin callback de error) y el mapa nunca recibiera datos.
 */
export const subscribeToEmployeeLocations = (userId, callback) => {
  try {
    const q = query(
      collection(db, 'locations'),
      where('userId', '==', userId),
      where('date', '==', localDateStr())
    );

    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        const locations = [];
        querySnapshot.forEach((doc) => {
          locations.push({
            id: doc.id,
            ...doc.data(),
            timestamp: doc.data().timestamp.toDate(),
          });
        });
        locations.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        callback(locations.slice(0, 1));
      },
      (error) => console.warn('[firebaseService] subscribeToEmployeeLocations error', error)
    );

    return unsubscribe;
  } catch (error) {
    console.error('Error subscribing to locations:', error);
    return () => {};
  }
};

/**
 * Listener en tiempo real para ubicaciones de múltiples empleados.
 * Útil para mostrar a todos los empleados en el mapa.
 *
 * Misma corrección que subscribeToEmployeeLocations: filtros de igualdad
 * (userId + date de hoy) en vez de where + orderBy, y manejo de errores
 * para no fallar en silencio.
 */
export const subscribeToAllEmployeeLocations = (employeeIds, callback) => {
  try {
    const today = localDateStr();
    const unsubscribers = employeeIds.map((userId) => {
      const q = query(
        collection(db, 'locations'),
        where('userId', '==', userId),
        where('date', '==', today)
      );

      return onSnapshot(
        q,
        (querySnapshot) => {
          const locations = [];
          querySnapshot.forEach((doc) => {
            locations.push({
              id: doc.id,
              ...doc.data(),
              timestamp: doc.data().timestamp.toDate(),
            });
          });
          locations.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
          callback({ userId, locations: locations.slice(0, 1) });
        },
        (error) => console.warn(`[firebaseService] subscribeToAllEmployeeLocations error (${userId})`, error)
      );
    });

    // Retornar función para desuscribirse de todos
    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  } catch (error) {
    console.error('Error subscribing to all locations:', error);
    return () => {};
  }
};

/**
 * Ubicaciones de un empleado en una fecha concreta (YYYY-MM-DD).
 * Usa dos filtros de igualdad para evitar índice compuesto.
 */
export const getEmployeeLocationsForDate = async (userId, dateStr) => {
  try {
    const q = query(
      collection(db, 'locations'),
      where('userId', '==', userId),
      where('date', '==', dateStr),
      limit(500)
    );
    const snap = await getDocs(q);
    const locs = snap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
      timestamp: d.data().timestamp?.toDate() ?? null,
    }));
    return locs.sort((a, b) => (a.timestamp?.getTime() ?? 0) - (b.timestamp?.getTime() ?? 0));
  } catch (error) {
    console.error('Error getting locations for date:', error);
    return [];
  }
};

/**
 * Eliminar ubicación (opcional, para limpiar datos antiguos)
 */
export const deleteLocation = async (locationId) => {
  try {
    await deleteDoc(doc(db, 'locations', locationId));
  } catch (error) {
    console.error('Error deleting location:', error);
    throw error;
  }
};
