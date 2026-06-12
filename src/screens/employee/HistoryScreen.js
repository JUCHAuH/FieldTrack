import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getHistory } from '../../services/storageService';
import colors from '../../theme/colors';

const formatDate = () => {
  const now = new Date();
  return now.toLocaleDateString('es-BO', { month: 'long', year: 'numeric' });
};

const calcStats = (history) => {
  if (history.length === 0) return { totalHours: '0h', totalDays: 0, avgHours: '0h' };

  const totalMs = history.reduce((sum, r) => sum + (r.durationMs ?? 0), 0);
  const totalMins = Math.round(totalMs / 60000);
  const totalH = Math.floor(totalMins / 60);
  const totalM = totalMins % 60;

  const avgMins = Math.round(totalMins / history.length);
  const avgH = Math.floor(avgMins / 60);
  const avgM = avgMins % 60;

  return {
    totalHours: totalM > 0 ? `${totalH}h ${String(totalM).padStart(2, '0')}m` : `${totalH}h`,
    totalDays: history.length,
    avgHours: avgM > 0 ? `${avgH}h ${String(avgM).padStart(2, '0')}m` : `${avgH}h`,
  };
};

const HistoryScreen = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const load = async () => {
        setLoading(true);
        const hist = await getHistory();
        if (active) {
          setHistory(hist);
          setLoading(false);
        }
      };
      load();
      return () => { active = false; };
    }, [])
  );

  const stats = calcStats(history);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.appName}>Historial</Text>
        <Text style={styles.appSub}>Mis jornadas</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.summaryCard}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryVal}>{stats.totalHours}</Text>
            <Text style={styles.summaryLbl}>Total</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryVal}>{stats.totalDays}</Text>
            <Text style={styles.summaryLbl}>Jornadas</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryVal}>{stats.avgHours}</Text>
            <Text style={styles.summaryLbl}>Prom. diario</Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>{formatDate()}</Text>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} />
        ) : history.length === 0 ? (
          <Text style={styles.empty}>Sin jornadas registradas</Text>
        ) : (
          history.map((item, index) => (
            <View key={index} style={styles.historyItem}>
              <View style={styles.historyLeft}>
                <Text style={styles.historyDate}>{item.date}</Text>
                <Text style={styles.historyRange}>{item.range}</Text>
              </View>
              <Text style={styles.historyHours}>{item.hours}</Text>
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
  },
  appName: { fontSize: 16, fontWeight: '500', color: colors.text },
  appSub: { fontSize: 10, color: colors.textHint },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 8 },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: colors.border,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryVal: { fontSize: 20, fontWeight: '500', color: colors.text, marginBottom: 2 },
  summaryLbl: { fontSize: 10, color: colors.textHint, textAlign: 'center' },
  summaryDivider: { width: 0.5, height: 36, backgroundColor: colors.border },
  sectionLabel: {
    fontSize: 10,
    color: colors.textHint,
    textTransform: 'capitalize',
    letterSpacing: 0.6,
    marginBottom: 4,
    marginTop: 4,
  },
  empty: { fontSize: 12, color: colors.textHint, textAlign: 'center', marginTop: 20 },
  historyItem: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: colors.border,
    padding: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  historyLeft: { gap: 2 },
  historyDate: { fontSize: 12, fontWeight: '500', color: colors.text },
  historyRange: { fontSize: 10, color: colors.textHint },
  historyHours: { fontSize: 13, fontWeight: '500', color: colors.primaryLight },
});

export default HistoryScreen;
