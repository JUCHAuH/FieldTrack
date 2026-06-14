import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, SafeAreaView, ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import Avatar from '../../components/common/Avatar';
import StatTile from '../../components/admin/StatTile';
import { getEmployeeLocationsForDate } from '../../services/firebaseService';
import { getSessionByUserAndDate } from '../../services/sessionsService';
import { localDateStr } from '../../utils/date';
import colors from '../../theme/colors';

// ─── Utilidades geográficas ───────────────────────────────────────────────────

const haversineM = (a, b) => {
  const R = 6371000;
  const toRad = (v) => (v * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const sin2 = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(sin2), Math.sqrt(1 - sin2));
};

const calcTotalKm = (locs) => {
  let total = 0;
  for (let i = 1; i < locs.length; i++) total += haversineM(locs[i - 1], locs[i]);
  return (total / 1000).toFixed(1);
};

// Detecta paradas: zonas donde el empleado permaneció > minMs dentro de radiusM metros
const detectStops = (locs, minMs = 300000, radiusM = 50) => {
  if (locs.length < 2) return [];
  const stops = [];
  let groupStart = 0;

  for (let i = 1; i <= locs.length; i++) {
    const moved =
      i === locs.length ||
      haversineM(locs[groupStart], locs[i]) > radiusM;

    if (moved) {
      const durationMs =
        (locs[i - 1].timestamp?.getTime() ?? 0) -
        (locs[groupStart].timestamp?.getTime() ?? 0);
      if (durationMs >= minMs) {
        stops.push({
          latitude: locs[groupStart].latitude,
          longitude: locs[groupStart].longitude,
          startTime: locs[groupStart].timestamp,
          durationMs,
        });
      }
      groupStart = i;
    }
  }
  return stops;
};

const calcRegion = (locs) => {
  if (locs.length === 0) return { latitude: -17.7863, longitude: -63.1812, latitudeDelta: 0.05, longitudeDelta: 0.05 };
  const lats = locs.map((l) => l.latitude);
  const lngs = locs.map((l) => l.longitude);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const pad = 0.003;
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max(maxLat - minLat + pad, 0.01),
    longitudeDelta: Math.max(maxLng - minLng + pad, 0.01),
  };
};

// ─── Fechas ────────────────────────────────────────────────────────────────────

const toDateStr = (d) => localDateStr(d);

const isToday = (d) => toDateStr(d) === toDateStr(new Date());

const fmtDateLabel = (d) =>
  d.toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'short' });

// ─── Formato ─────────────────────────────────────────────────────────────────

const fmtTime = (date) =>
  date?.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }) ?? '--:--';

const fmtDuration = (ms) => {
  if (!ms) return '--';
  const m = Math.round(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`;
};

const fmtElapsed = (startDate) => fmtDuration(Date.now() - (startDate?.getTime() ?? Date.now()));

// ─── Componente ──────────────────────────────────────────────────────────────

const EmployeeDetailScreen = () => {
  const navigation = useNavigation();
  const { employee, date } = useRoute().params;

  const [selectedDate, setSelectedDate] = useState(() => (date ? new Date(`${date}T12:00:00`) : new Date()));
  const [session, setSession] = useState(null);
  const [locations, setLocations] = useState([]);
  const [stops, setStops] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const dateStr = toDateStr(selectedDate);
      const [locs, sess] = await Promise.all([
        getEmployeeLocationsForDate(employee.id, dateStr),
        getSessionByUserAndDate(employee.id, dateStr),
      ]);
      if (!active) return;
      setLocations(locs);
      setStops(detectStops(locs));
      setSession(sess);
      setLoading(false);
    };
    load();
    return () => { active = false; };
  }, [employee.id, selectedDate]);

  const changeDate = (delta) => {
    setSelectedDate((d) => {
      const nd = new Date(d);
      nd.setDate(nd.getDate() + delta);
      return nd;
    });
  };

  const totalKm = locations.length > 1 ? calcTotalKm(locations) : '0.0';
  const region = calcRegion(locations);
  const dateIsToday = isToday(selectedDate);

  const isActive = session && !session.endTime;
  const hoursLabel = session
    ? (isActive ? fmtElapsed(session.startTime) : fmtDuration(session.durationMs))
    : '—';
  const sinceLabel = session?.startTime ? fmtTime(session.startTime) : null;
  const statusLabel = session
    ? (isActive ? '● activo ahora' : 'Jornada completada')
    : (dateIsToday ? 'Sin jornada hoy' : 'Sin jornada este día');

  // Construir línea de tiempo: inicio, puntos de ruta por hora, paradas, fin
  const timeline = [];
  if (session?.startTime) {
    timeline.push({ time: fmtTime(session.startTime), label: 'Inicio de jornada', color: colors.success });
  }

  // Muestreo horario: un punto representativo por cada hora con datos
  const hourly = [];
  let lastHour = null;
  for (const loc of locations) {
    if (!loc.timestamp) continue;
    const h = loc.timestamp.getHours();
    if (h !== lastHour) {
      hourly.push(loc);
      lastHour = h;
    }
  }
  for (const loc of hourly) {
    timeline.push({
      time: fmtTime(loc.timestamp),
      label: `Punto registrado · ${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)}`,
      color: colors.primaryLight,
    });
  }

  for (const stop of stops) {
    timeline.push({
      time: fmtTime(stop.startTime),
      label: `Parada · ${fmtDuration(stop.durationMs)}`,
      color: colors.warning,
    });
  }

  if (isActive) {
    timeline.push({ time: 'ahora', label: 'En movimiento', color: colors.primaryLight });
  } else if (session?.endTime) {
    timeline.push({ time: fmtTime(session.endTime), label: 'Fin de jornada', color: colors.danger });
  }

  // Ordenar timeline cronológicamente (excepto "ahora" que va al final)
  timeline.sort((a, b) => {
    if (a.time === 'ahora') return 1;
    if (b.time === 'ahora') return -1;
    return a.time.localeCompare(b.time);
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Volver</Text>
        </TouchableOpacity>
        <View>
          <Text style={styles.appName}>Detalle</Text>
          <Text style={styles.appSub}>Ruta del día</Text>
        </View>
        <View style={styles.adminBadge}>
          <Text style={styles.adminBadgeText}>Admin</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
      >
        {/* Tarjeta del empleado */}
        <View style={styles.empCard}>
          <Avatar initials={employee.initials} size={44} color="#1e2a40" />
          <View style={styles.empInfo}>
            <Text style={styles.empName}>{employee.name}</Text>
            <Text style={styles.empSub}>{statusLabel}</Text>
          </View>
          <View style={styles.empRight}>
            <Text style={styles.empHours}>{hoursLabel}</Text>
            <Text style={styles.empSince}>
              {sinceLabel ? `desde ${sinceLabel}` : 'sin iniciar'}
            </Text>
          </View>
        </View>

        {/* Selector de fecha */}
        <View style={styles.dateNav}>
          <TouchableOpacity onPress={() => changeDate(-1)} style={styles.dateNavBtn}>
            <Text style={styles.dateNavArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.dateNavLabel}>
            {dateIsToday ? 'Hoy' : fmtDateLabel(selectedDate)}
          </Text>
          <TouchableOpacity
            onPress={() => changeDate(1)}
            disabled={dateIsToday}
            style={styles.dateNavBtn}
          >
            <Text style={[styles.dateNavArrow, dateIsToday && styles.dateNavArrowDisabled]}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <View style={styles.statRow}>
          <StatTile value={`${totalKm}`} label="km" valueSize={18} />
          <StatTile value={stops.length} label="paradas" valueSize={18} />
          <StatTile value={sinceLabel ?? '—'} label="ingreso" valueSize={18} />
        </View>

        {/* Mapa */}
        {loading ? (
          <View style={styles.mapPlaceholder}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <MapView style={styles.map} region={region} zoomEnabled scrollEnabled>
            {locations.length > 1 && (
              <Polyline
                coordinates={locations.map((l) => ({ latitude: l.latitude, longitude: l.longitude }))}
                strokeColor={colors.primaryLight}
                strokeWidth={3}
              />
            )}
            {stops.map((stop, i) => (
              <Marker
                key={i}
                coordinate={{ latitude: stop.latitude, longitude: stop.longitude }}
                title={`Parada ${i + 1}`}
                description={fmtDuration(stop.durationMs)}
                pinColor={colors.warning}
              />
            ))}
            {locations.length > 0 && (
              <Marker
                coordinate={{ latitude: locations[0].latitude, longitude: locations[0].longitude }}
                title="Inicio"
                pinColor={colors.success}
              />
            )}
            {locations.length > 1 && (
              <Marker
                coordinate={{
                  latitude: locations[locations.length - 1].latitude,
                  longitude: locations[locations.length - 1].longitude,
                }}
                title="Última posición"
                pinColor={colors.primaryLight}
              />
            )}
          </MapView>
        )}

        {/* Línea de tiempo */}
        {timeline.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Línea de tiempo</Text>
            {timeline.map((item, i) => (
              <View key={i}>
                <View style={styles.timelineItem}>
                  <Text style={styles.timelineTime}>{item.time}</Text>
                  <View style={[styles.timelineDot, { backgroundColor: item.color }]} />
                  <Text style={[styles.timelineLabel, { color: item.color }]}>{item.label}</Text>
                </View>
                {i < timeline.length - 1 && <View style={styles.timelineLine} />}
              </View>
            ))}
          </>
        )}

        {!loading && locations.length === 0 && (
          <Text style={styles.empty}>
            {dateIsToday ? 'Sin datos de ubicación para hoy' : 'Sin datos de ubicación para este día'}
          </Text>
        )}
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
  backBtn: { fontSize: 13, color: colors.primaryLight },
  appName: { fontSize: 16, fontWeight: '500', color: colors.text, textAlign: 'center' },
  appSub: { fontSize: 10, color: colors.textHint, textAlign: 'center' },
  adminBadge: {
    backgroundColor: '#1e1a30',
    borderWidth: 0.5,
    borderColor: '#3a2a50',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  adminBadgeText: { fontSize: 11, color: colors.admin },
  scroll: { flex: 1 },
  body: { padding: 16, gap: 10 },
  empCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: colors.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  empInfo: { flex: 1 },
  empName: { fontSize: 15, fontWeight: '500', color: colors.text, marginBottom: 2 },
  empSub: { fontSize: 11, color: colors.textHint },
  empRight: { alignItems: 'flex-end' },
  empHours: { fontSize: 18, fontWeight: '500', color: colors.primaryLight, marginBottom: 2 },
  empSince: { fontSize: 10, color: colors.textHint },
  dateNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: colors.border,
    paddingHorizontal: 4,
  },
  dateNavBtn: { paddingHorizontal: 18, paddingVertical: 8 },
  dateNavArrow: { fontSize: 20, color: colors.primaryLight, fontWeight: '600' },
  dateNavArrowDisabled: { color: colors.border },
  dateNavLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.text,
    textTransform: 'capitalize',
  },
  statRow: { flexDirection: 'row', gap: 8 },
  map: { height: 240, borderRadius: 14, overflow: 'hidden' },
  mapPlaceholder: {
    height: 240,
    borderRadius: 14,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionLabel: {
    fontSize: 10,
    color: colors.textHint,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
  },
  timelineTime: { fontSize: 10, color: colors.primaryLight, minWidth: 36 },
  timelineDot: { width: 10, height: 10, borderRadius: 5 },
  timelineLabel: { fontSize: 13, fontWeight: '500', flex: 1 },
  timelineLine: {
    width: 1,
    height: 16,
    backgroundColor: colors.border,
    marginLeft: 50,
  },
  empty: { fontSize: 12, color: colors.textHint, textAlign: 'center', marginTop: 10 },
});

export default EmployeeDetailScreen;
