import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  getDocs,
  Timestamp,
  onSnapshot,
  deleteDoc,
  doc,
  limit,
} from 'firebase/firestore';
import { db } from './firebaseConfig';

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
      date: new Date().toISOString().split('T')[0], // YYYY-MM-DD para queries sin índice compuesto
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving location:', error);
    throw error;
  }
};

/**
 * Obtener últimas ubicaciones de un empleado
 */
export const getEmployeeLocations = async (userId, limitCount = 50) => {
  try {
    const q = query(
      collection(db, 'locations'),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc'),
      limit(limitCount)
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
    return locations;
  } catch (error) {
    console.error('Error getting employee locations:', error);
    return [];
  }
};

/**
 * Listener en tiempo real para ubicaciones de empleado
 * Útil para el mapa en admin
 */
export const subscribeToEmployeeLocations = (userId, callback) => {
  try {
    const q = query(
      collection(db, 'locations'),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc'),
      limit(1)
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const locations = [];
      querySnapshot.forEach((doc) => {
        locations.push({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp.toDate(),
        });
      });
      callback(locations);
    });

    return unsubscribe;
  } catch (error) {
    console.error('Error subscribing to locations:', error);
    return () => {};
  }
};

/**
 * Listener en tiempo real para ubicaciones de múltiples empleados
 * Útil para mostrar a todos los empleados en el mapa
 */
export const subscribeToAllEmployeeLocations = (employeeIds, callback) => {
  try {
    // Para cada empleado, obtener su última ubicación
    const unsubscribers = employeeIds.map((userId) => {
      const q = query(
        collection(db, 'locations'),
        where('userId', '==', userId),
        orderBy('timestamp', 'desc'),
        limit(1)
      );

      return onSnapshot(q, (querySnapshot) => {
        const locations = [];
        querySnapshot.forEach((doc) => {
          locations.push({
            id: doc.id,
            ...doc.data(),
            timestamp: doc.data().timestamp.toDate(),
          });
        });
        callback({ userId, locations });
      });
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
