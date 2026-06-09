import React from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import EmployeeRow from '../../components/admin/EmployeeRow';
import colors from '../../theme/colors';

const employees = [
  { id: '1', initials: 'CG', name: 'Carlos García', status: 'active', location: 'Av. Heroínas', lat: -16.2932, lng: -63.2006 },
  { id: '2', initials: 'ML', name: 'María López', status: 'active', location: 'Calle Sucre', lat: -16.2900, lng: -63.2050 },
  { id: '3', initials: 'RV', name: 'Roberto Vera', status: 'late', location: 'Calle 25 de Mayo', lat: -16.2950, lng: -63.1980 },
  { id: '4', initials: 'AM', name: 'Ana Mamani', status: 'active', location: 'Av. Blanco Galindo', lat: -16.2880, lng: -63.2100 },
  { id: '5', initials: 'JP', name: 'Jorge Pinto', status: 'inactive', location: null, lat: null, lng: null },
];

const avatarColors = ['#1e2a40', '#1a2e1a', '#2a2010', '#251a35', '#2a1a1a'];
const initialRegion = {
  latitude: -16.2932,
  longitude: -63.2006,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

const MapScreen = () => (
  <SafeAreaView style={styles.container}>
    <View style={styles.header}>
      <View>
        <Text style={styles.appName}>Mapa</Text>
        <Text style={styles.appSub}>Tiempo real</Text>
      </View>
      <View style={styles.adminBadge}>
        <Text style={styles.adminBadgeText}>Admin</Text>
      </View>
    </View>

    <MapView style={styles.map} initialRegion={initialRegion} zoomEnabled scrollEnabled>
      {employees
        .filter((e) => e.status !== 'inactive' && e.lat && e.lng)
        .map((emp, i) => (
          <Marker
            key={emp.id}
            coordinate={{ latitude: emp.lat, longitude: emp.lng }}
            title={emp.name}
            description={emp.location}
          >
            <View
              style={[
                styles.markerContainer,
                {
                  borderColor: emp.status === 'active' ? colors.success : colors.warning,
                },
              ]}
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
      {employees.map((emp, i) => (
        <EmployeeRow
          key={emp.id}
          employee={emp}
          avatarIndex={i}
          onPress={() => {}}
        />
      ))}
    </ScrollView>
  </SafeAreaView>
);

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
  markerText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.white,
  },
  scroll: { flex: 1 },
  body: { padding: 16, gap: 4 },
  sectionLabel: {
    fontSize: 10,
    color: colors.textHint,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
});

export default MapScreen;
