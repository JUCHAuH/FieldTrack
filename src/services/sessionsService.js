import {
  collection,
  addDoc,
  updateDoc,
  doc,
  query,
  where,
  getDocs,
  orderBy,
  limit,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebaseConfig';

/**
 * Inicia una jornada en Firestore.
 * Devuelve el ID del documento creado para poder cerrarlo después.
 */
export const startSession = async (userId) => {
  const now = Timestamp.now();
  const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  const docRef = await addDoc(collection(db, 'sessions'), {
    userId,
    startTime: now,
    endTime: null,
    date,
    durationMs: null,
  });

  return docRef.id;
};

/**
 * Cierra una jornada con su timestamp de fin y duración.
 */
export const endSession = async (sessionId, startTs) => {
  const endTime = Timestamp.now();
  const durationMs = endTime.toMillis() - startTs;

  await updateDoc(doc(db, 'sessions', sessionId), {
    endTime,
    durationMs,
  });
};

/**
 * Busca la jornada activa (sin endTime) del usuario.
 * Usado para recuperar estado si la app se cierra durante una jornada.
 */
export const getActiveSession = async (userId) => {
  const q = query(
    collection(db, 'sessions'),
    where('userId', '==', userId),
    where('endTime', '==', null),
    limit(1)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() };
};

/**
 * Todas las jornadas del día de hoy (para el Dashboard admin).
 * Ordenado client-side para evitar índice compuesto en Firestore.
 */
export const getTodaySessions = async () => {
  const today = new Date().toISOString().split('T')[0];
  const q = query(
    collection(db, 'sessions'),
    where('date', '==', today)
  );
  const snap = await getDocs(q);
  const sessions = snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    startTime: d.data().startTime?.toDate() ?? null,
    endTime: d.data().endTime?.toDate() ?? null,
  }));
  return sessions.sort((a, b) => (b.startTime?.getTime() ?? 0) - (a.startTime?.getTime() ?? 0));
};

/**
 * Historial de jornadas de un empleado (para admin HistoryScreen y EmployeeDetail).
 * Ordenado client-side para evitar índice compuesto en Firestore.
 */
export const getSessionsByUserId = async (userId, limitCount = 30) => {
  const q = query(
    collection(db, 'sessions'),
    where('userId', '==', userId),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  const sessions = snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    startTime: d.data().startTime?.toDate() ?? null,
    endTime: d.data().endTime?.toDate() ?? null,
  }));
  return sessions.sort((a, b) => (b.startTime?.getTime() ?? 0) - (a.startTime?.getTime() ?? 0));
};

/**
 * Todas las jornadas de los últimos N días, agrupadas por fecha.
 * Usa filtro por campo `date` (string YYYY-MM-DD) para evitar índices compuestos.
 */
export const getAllSessionsByDate = async (limitDays = 7) => {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - limitDays);
  const cutoffStr = cutoff.toISOString().split('T')[0];

  const q = query(
    collection(db, 'sessions'),
    where('date', '>=', cutoffStr),
    limit(200)
  );
  const snap = await getDocs(q);
  const sessions = snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    startTime: d.data().startTime?.toDate() ?? null,
    endTime: d.data().endTime?.toDate() ?? null,
  }));

  // Agrupar por date y ordenar por fecha descendente
  const grouped = {};
  for (const s of sessions) {
    if (!grouped[s.date]) grouped[s.date] = [];
    grouped[s.date].push(s);
  }
  for (const date in grouped) {
    grouped[date].sort((a, b) => (b.startTime?.getTime() ?? 0) - (a.startTime?.getTime() ?? 0));
  }
  return grouped;
};
