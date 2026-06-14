import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Avatar from '../../components/common/Avatar';
import StatTile from '../../components/admin/StatTile';
import { getAllEmployees } from '../../services/userManagementService';
import { getAllSessionsByDate } from '../../services/sessionsService';
import colors from '../../theme/colors';

const avatarColors = ['#1e2a40', '#1a2e1a', '#2a2010', '#251a35', '#2a1a1a'];

const getInitials = (name = '') =>
  name.split(' ').slice(0, 2).map((n) => n[0] ?? '').join('').toUpperCase();

const formatTime = (date) =>
  date?.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }) ?? '--:--';

const formatDuration = (ms) => {
  if (!ms) return '--';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${h}h ${String(m).padStart(2, '0')}m`;
};

const formatDateLabel = (dateStr) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'short' });
};

const HistoryScreen = () => {
  const navigation = useNavigation();
  const [grouped, setGrouped] = useState({});
  const [userMap, setUserMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [emps, sessionGroups] = await Promise.all([
        getAllEmployees(),
        getAllSessionsByDate(7),
      ]);
      const map = {};
      for (const emp of emps) map[emp.uid] = emp;
      setUserMap(map);
      setGrouped(sessionGroups);
    } catch (e) {
      console.warn('[AdminHistory] load error', e);
      setError('No se pudo cargar el historial. Revisa tu conexión.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
  const totalSessions = Object.values(grouped).reduce((s, arr) => s + arr.length, 0);
  const totalEmployees = Object.keys(userMap).length;

  const avgDuration = () => {
    const allSessions = Object.values(grouped).flat().filter((s) => s.durationMs);
    if (allSessions.length === 0) return '--';
    const avg = allSessions.reduce((s, r) => s + r.durationMs, 0) / allSessions.length;
    return formatDuration(avg);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.appName}>Historial</Text>
          <Text style={styles.appSub}>Últimos 7 días</Text>
        </View>
        <View style={styles.adminBadge}>
          <Text style={styles.adminBadgeText}>Admin</Text>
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
          <StatTile value={totalEmployees} label="Empleados" />
          <StatTile value={totalSessions} label="Jornadas" />
          <StatTile value={avgDuration()} label="Prom. diario" />
        </View>

        {error ? (
          <Text style={styles.errorMsg}>{error}</Text>
        ) : loading ? (
          <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 20 }} />
        ) : dates.length === 0 ? (
          <Text style={styles.empty}>Sin jornadas registradas</Text>
        ) : (
          dates.map((date) => (
            <View key={date}>
              <Text style={styles.sectionLabel}>{formatDateLabel(date)}</Text>
              {grouped[date].map((session, i) => {
                const emp = userMap[session.userId];
                if (!emp) return null;
                const colorIdx = Object.keys(userMap).indexOf(session.userId);
                return (
                  <TouchableOpacity
                    key={session.id}
                    style={styles.recordRow}
                    onPress={() => navigation.navigate('EmployeeDetail', {
                      employee: { id: emp.uid, name: emp.displayName, initials: getInitials(emp.displayName) },
                      date: session.date,
                    })}
                  >
                    <Avatar
                      initials={getInitials(emp.displayName)}
                      size={36}
                      color={avatarColors[colorIdx % avatarColors.length]}
                    />
                    <View style={styles.recInfo}>
                      <Text style={styles.recName}>{emp.displayName}</Text>
                      <Text style={styles.recRange}>
                        {formatTime(session.startTime)}
                        {session.endTime ? ` — ${formatTime(session.endTime)}` : ' — en curso'}
                      </Text>
                    </View>
                    <View style={styles.recRight}>
                      <Text style={styles.recHours}>{formatDuration(session.durationMs)}</Text>
                      {!session.endTime && (
                        <Text style={styles.recActive}>● activo</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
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
  scroll: { flex: 1 },
  body: { padding: 16, gap: 8 },
  statRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  sectionLabel: {
    fontSize: 10,
    color: colors.textHint,
    textTransform: 'capitalize',
    letterSpacing: 0.6,
    marginTop: 8,
    marginBottom: 6,
  },
  empty: { fontSize: 12, color: colors.textHint, textAlign: 'center', marginTop: 20 },
  errorMsg: { fontSize: 12, color: colors.danger, textAlign: 'center', marginTop: 20, paddingHorizontal: 16 },
  recordRow: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: colors.border,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  recInfo: { flex: 1 },
  recName: { fontSize: 12, fontWeight: '500', color: colors.text, marginBottom: 2 },
  recRange: { fontSize: 10, color: colors.textHint },
  recRight: { alignItems: 'flex-end', gap: 2 },
  recHours: { fontSize: 12, fontWeight: '500', color: colors.primaryLight },
  recActive: { fontSize: 10, color: colors.success },
});

export default HistoryScreen;
