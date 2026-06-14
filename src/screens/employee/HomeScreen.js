import React, { useState, useRef, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import ClockCard from '../../components/employee/ClockCard';
import Button from '../../components/common/Button';
import locationService, {
  requestPermissions,
  startTracking,
  stopTracking,
} from '../../services/locationService';
import {
  saveSession,
  getSession,
  clearSession,
  addHistoryRecord,
  getHistory,
} from '../../services/storageService';
import { startSession, endSession, getActiveSession } from '../../services/sessionsService';
import colors from '../../theme/colors';

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Buen día';
  if (h < 18) return 'Buenas tardes';
  return 'Buenas noches';
};

const formatHoursLabel = (startTs, endTs) => {
  const mins = Math.round((endTs - startTs) / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
};

const HomeScreen = () => {
  const { user, logout } = useAuth();
  const [isWorking, setIsWorking] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [startTime, setStartTime] = useState(null);
  const [history, setHistory] = useState([]);
  const intervalRef = useRef(null);

  useEffect(() => {
    const restore = async () => {
      const [localSession, hist] = await Promise.all([getSession(), getHistory()]);
      setHistory(hist.slice(0, 3));

      let session = localSession;

      if (!session) {
        // Storage local vacío (reinstalación, caché limpiada) pero puede haber
        // quedado una jornada abierta en Firestore (endTime: null). Sin esto,
        // ese registro queda "activo" para siempre en el panel del admin.
        try {
          const orphan = await getActiveSession(user.uid);
          if (orphan) {
            session = {
              startTs: orphan.startTime?.toMillis() ?? Date.now(),
              sessionId: orphan.id,
            };
            await saveSession(session);
          }
        } catch (e) {
          console.warn('[HomeScreen] No se pudo verificar sesión activa', e);
        }
      }

      if (session) {
        const elapsed = Math.floor((Date.now() - session.startTs) / 1000);
        setStartTime(new Date(session.startTs));
        setSeconds(elapsed);
        setIsWorking(true);
        intervalRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
        // Reinicia el tracking (foreground + background) si la app fue cerrada y reabierta
        startTracking();
        locationService.startBackgroundLocationTracking();
      }
    };
    restore();
    return () => clearInterval(intervalRef.current);
  }, []);

  const handleStart = async () => {
    const now = new Date();
    const startTs = now.getTime();

    // Guardar sesión en Firestore y obtener su ID para poder cerrarla después
    let sessionId = null;
    try {
      sessionId = await startSession(user.uid);
    } catch (e) {
      console.warn('[HomeScreen] No se pudo crear sesión en Firestore', e);
    }

    // Persistir localmente (incluye sessionId para el cierre)
    await saveSession({ startTs, sessionId });

    // Tracking foreground (mientras la app está abierta)
    await startTracking();

    // Tracking background (pantalla bloqueada) — pide permiso "Permitir siempre"
    locationService.startBackgroundLocationTracking();

    setStartTime(now);
    setSeconds(0);
    setIsWorking(true);
    intervalRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
  };

  const handleStop = async () => {
    clearInterval(intervalRef.current);

    const endTs = Date.now();
    const startTs = startTime?.getTime() ?? endTs;

    // Cerrar sesión en Firestore
    const session = await getSession();
    if (session?.sessionId) {
      try {
        await endSession(session.sessionId, startTs);
      } catch (e) {
        console.warn('[HomeScreen] No se pudo cerrar sesión en Firestore', e);
      }
    }

    const record = {
      date: startTime?.toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'short' }),
      range: `${startTime?.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })} — ${new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}`,
      hours: formatHoursLabel(startTs, endTs),
      durationMs: endTs - startTs,
    };

    await Promise.all([
      clearSession(),
      addHistoryRecord(record),
      stopTracking(),
      locationService.stopBackgroundLocationTracking(),
    ]);

    const hist = await getHistory();
    setHistory(hist.slice(0, 3));
    setIsWorking(false);
    setSeconds(0);
    setStartTime(null);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.appName}>Registro</Text>
          <Text style={styles.appSub}>Control de asistencia</Text>
        </View>
        <Text style={styles.logoutBtn} onPress={logout}>Salir</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.greeting}>
          <Text style={styles.greetingText}>{getGreeting()},</Text>
          <Text style={styles.workerName}>{user?.displayName}</Text>
        </View>

        <ClockCard isWorking={isWorking} seconds={seconds} startTime={startTime} />

        {!isWorking ? (
          <Button label="Iniciar jornada" onPress={handleStart} variant="primary" />
        ) : (
          <Button label="Finalizar jornada" onPress={handleStop} variant="danger" />
        )}

        <View>
          <Text style={styles.sectionLabel}>Últimas jornadas</Text>
          {history.length === 0 ? (
            <Text style={styles.empty}>Sin jornadas registradas</Text>
          ) : (
            history.map((item, i) => (
              <View key={i} style={styles.historyItem}>
                <View>
                  <Text style={styles.historyDate}>{item.date}</Text>
                  <Text style={styles.historyRange}>{item.range}</Text>
                </View>
                <Text style={styles.historyHours}>{item.hours}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    padding: 16,
    paddingBottom: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  appName: { fontSize: 16, fontWeight: '500', color: colors.text },
  appSub: { fontSize: 10, color: colors.textHint },
  logoutBtn: { fontSize: 13, color: colors.textMuted },
  scroll: { flex: 1 },
  body: { padding: 16, gap: 12 },
  greeting: { marginBottom: 4 },
  greetingText: { fontSize: 13, color: colors.textHint },
  workerName: { fontSize: 20, fontWeight: '500', color: colors.text },
  sectionLabel: {
    fontSize: 10,
    color: colors.textHint,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  empty: { fontSize: 12, color: colors.textHint, textAlign: 'center', marginTop: 8 },
  historyItem: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: colors.border,
    padding: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  historyDate: { fontSize: 12, color: colors.text, fontWeight: '500' },
  historyRange: { fontSize: 10, color: colors.textHint },
  historyHours: { fontSize: 13, color: colors.primaryLight, fontWeight: '500' },
});

export default HomeScreen;
