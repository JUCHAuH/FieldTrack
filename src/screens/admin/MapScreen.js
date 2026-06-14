import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MapView, { Marker } from 'react-native-maps';
import EmployeeRow from '../../components/admin/EmployeeRow';
import { getAllEmployees } from '../../services/userManagementService';
import { subscribeToAllEmployeeLocations } from '../../services/firebaseService';
import { getTodaySessions } from '../../services/sessionsService';
import colors from '../../theme/colors';

const avatarColors = ['#1e2a40', '#1a2e1a', '#2a2010', '#251a35', '#2a1a1a'];

const getInitials = (name = '') =>
  name.split(' ').slice(0, 2).map((n) => n[0] ?? '').join('').toUpperCase();

const DEFAULT_REGION = {
  latitude: -17.7863,
  longitude: -63.1812,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

const MapScreen = () => {
  const navigation = useNavigation();
  const [employees, setEmployees] = useState([]);
  const [locations, setLocations] = useState({}); // { userId: { latitude, longitude } }
  const [loading, setLoading] = useState(true);
  const unsubscribeRef = useRef(null);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        const [emps, sessions] = await Promise.all([
          getAllEmployees(),
          getTodaySessions(),
        ]);
        if (!mounted) return;

        const sessionByUser = {};
        for (const s of sessions) {
          if (!sessionByUser[s.userId] ||
              (s.startTime?.getTime() ?? 0) > (sessionByUser[s.userId].startTime?.getTime() ?? 0)) {
            sessionByUser[s.userId] = s;
          }
        }

        const enriched = emps.map((emp, i) => ({
          id: emp.uid,
          initials: getInitials(emp.displayName),
          name: emp.displayName,
          avatarColor: avatarColors[i % avatarColors.length],
          status: sessionByUser[emp.uid]?.endTime === null ? 'active' : 'inactive',
        }));

        setEmployees(enriched);
        setLoading(false);

        // Suscribirse a ubicaciones en tiempo real solo de empleados activos
        const activeIds = enriched
          .filter((e) => e.status === 'active')
          .map((e) => e.id);

        if (activeIds.length > 0) {
          unsubscribeRef.current = subscribeToAllEmployeeLocations(
            activeIds,
            ({ userId, locations: locs }) => {
              if (!mounted) return;
              if (locs.length > 0) {
                setLocations((prev) => ({
                  ...prev,
                  [userId]: {
                    latitude: locs[0].latitude,
                    longitude: locs[0].longitude,
                  },
                }));
              }
            }
          );
        }
      } catch (e) {
        console.warn('[MapScreen] init error', e);
        if (mounted) setLoading(false);
      }
    };

    init();

    return () => {
      mounted = false;
      if (unsubscribeRef.current) unsubscribeRef.current();
    };
  }, []);

  const activeEmployees = employees.filter(
    (e) => e.status === 'active' && locations[e.id]
  );

  // Centrar mapa en el primer empleado activo con ubicación conocida
  const initialRegion =
    activeEmployees.length > 0
      ? {
          latitude: locations[activeEmployees[0].id].latitude,
          longitude: locations[activeEmployees[0].id].longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }
      : DEFAULT_REGION;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.appName}>Mapa</Text>
          <Text style={styles.appSub}>Tiempo real · {activeEmployees.length} activos</Text>
        </View>
        <View style={styles.adminBadge}>
          <Text style={styles.adminBadgeText}>Admin</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <>
          <MapView style={styles.map} initialRegion={initialRegion} zoomEnabled scrollEnabled>
            {activeEmployees.map((emp) => (
              <Marker
                key={emp.id}
                coordinate={locations[emp.id]}
                title={emp.name}
              >
                <View
                  style={[styles.markerContainer, { borderColor: colors.success }]}
                >
                  <Text style={styles.markerText}>{emp.initials}</Text>
                </View>
              </Marker>
            ))}
          </MapView>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.sectionLabel}>Ubicaciones actuales</Text>
            {employees.length === 0 ? (
              <Text style={styles.empty}>No hay empleados registrados</Text>
            ) : (
              employees.map((emp, i) => (
                <EmployeeRow
                  key={emp.id}
                  employee={emp}
                  avatarColor={emp.avatarColor}
                  onPress={() => navigation.navigate('EmployeeDetail', {
                    employee: { id: emp.id, name: emp.name, initials: emp.initials },
                  })}
                />
              ))
            )}
          </ScrollView>
        </>
      )}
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
  adminBadge: {
    backgroundColor: '#1e1a30',
    borderWidth: 0.5,
    borderColor: '#3a2a50',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  adminBadgeText: { fontSize: 11, color: colors.admin },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  map: { height: 280 },
  markerContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  markerText: { fontSize: 12, fontWeight: '600', color: colors.white },
  scroll: { flex: 1 },
  body: { padding: 16, gap: 4 },
  sectionLabel: {
    fontSize: 10,
    color: colors.textHint,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  empty: { fontSize: 12, color: colors.textHint, textAlign: 'center', marginTop: 20 },
});

export default MapScreen;
