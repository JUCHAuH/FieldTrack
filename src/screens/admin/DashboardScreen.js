import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, RefreshControl,
  StyleSheet, SafeAreaView, ActivityIndicator,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import EmployeeRow from '../../components/admin/EmployeeRow';
import StatTile from '../../components/admin/StatTile';
import { getAllEmployees } from '../../services/userManagementService';
import { getTodaySessions } from '../../services/sessionsService';
import colors from '../../theme/colors';

const avatarColors = ['#1e2a40', '#1a2e1a', '#2a2010', '#251a35', '#2a1a1a'];

const getInitials = (name = '') =>
  name.split(' ').slice(0, 2).map((n) => n[0] ?? '').join('').toUpperCase();

const formatSince = (date) =>
  date?.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }) ?? null;

const formatElapsed = (startDate) => {
  const ms = Date.now() - (startDate?.getTime() ?? 0);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${h}h ${String(m).padStart(2, '0')}m`;
};

const formatDuration = (ms) => {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${h}h ${String(m).padStart(2, '0')}m`;
};

const DashboardScreen = () => {
  const navigation = useNavigation();
  const { logout } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [emps, sessions] = await Promise.all([
        getAllEmployees(),
        getTodaySessions(),
      ]);

      const sessionByUser = {};
      for (const s of sessions) {
        if (!sessionByUser[s.userId] ||
            (s.startTime?.getTime() ?? 0) > (sessionByUser[s.userId].startTime?.getTime() ?? 0)) {
          sessionByUser[s.userId] = s;
        }
      }

      const enriched = emps.map((emp) => {
        const session = sessionByUser[emp.uid];
        const isActive = session && session.endTime === null;
        const isDone = session && session.endTime !== null;
        return {
          id: emp.uid,
          initials: getInitials(emp.displayName),
          name: emp.displayName,
          role: 'Empleado',
          since: session ? formatSince(session.startTime) : null,
          hours: isActive
            ? formatElapsed(session.startTime)
            : isDone ? formatDuration(session.durationMs) : null,
          status: isActive ? 'active' : 'inactive',
          _session: session ?? null,
          _emp: emp,
        };
      });

      setEmployees(enriched);
    } catch (e) {
      console.warn('[Dashboard] load error', e);
      setError('No se pudo cargar la información. Revisa tu conexión.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const activeCount = employees.filter((e) => e.status === 'active').length;
  const inactiveCount = employees.filter((e) => e.status === 'inactive').length;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.appName}>Panel admin</Text>
          <Text style={styles.appSub}>
            Hoy · {new Date().toLocaleDateString('es-BO', {
              weekday: 'long', day: 'numeric', month: 'short', year: 'numeric',
            })}
          </Text>
        </View>
        <View style={styles.headerRight}>
          <View style={styles.adminBadge}>
            <Text style={styles.adminBadgeText}>Admin</Text>
          </View>
          <Text style={styles.logoutBtn} onPress={logout}>Salir</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.statRow}>
          <StatTile value={activeCount} label="Activos" />
          <StatTile value={inactiveCount} label="Sin iniciar" />
          <StatTile value={employees.length} label="Total hoy" />
        </View>

        <Text style={styles.sectionLabel}>Empleados de hoy</Text>

        {error ? (
          <Text style={styles.errorMsg}>{error}</Text>
        ) : loading ? (
          <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 20 }} />
        ) : employees.length === 0 ? (
          <Text style={styles.empty}>No hay empleados registrados</Text>
        ) : (
          employees.map((emp, i) => (
            <EmployeeRow
              key={emp.id}
              employee={emp}
              avatarColor={avatarColors[i % avatarColors.length]}
              onPress={() => navigation.navigate('EmployeeDetail', { employee: emp })}
            />
          ))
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
  appName: { fontSize: 16, fontWeight: '500', color: colors.text },
  appSub: { fontSize: 10, color: colors.textHint, textTransform: 'capitalize' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  adminBadge: {
    backgroundColor: '#1e1a30',
    borderWidth: 0.5,
    borderColor: '#3a2a50',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  adminBadgeText: { fontSize: 11, color: colors.admin },
  logoutBtn: { fontSize: 13, color: colors.textMuted },
  scroll: { flex: 1 },
  body: { padding: 16, gap: 8 },
  statRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  sectionLabel: {
    fontSize: 10,
    color: colors.textHint,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
    marginTop: 4,
  },
  errorMsg: {
    fontSize: 12,
    color: colors.danger,
    textAlign: 'center',
    marginTop: 20,
    paddingHorizontal: 16,
  },
  empty: { fontSize: 12, color: colors.textHint, textAlign: 'center', marginTop: 20 },
});

export default DashboardScreen;
