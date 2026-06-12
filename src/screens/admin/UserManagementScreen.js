import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TextInput,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { getAllEmployees, createUserWithRole, updateUserStatus } from '../../services/userManagementService';
import Avatar from '../../components/common/Avatar';
import Button from '../../components/common/Button';
import colors from '../../theme/colors';

const UserManagementScreen = () => {
  const { user } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    email: '',
    displayName: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Verificar que solo admin pueda acceder
  useEffect(() => {
    if (user?.role !== 'admin') {
      Alert.alert('Acceso denegado', 'Solo administradores pueden acceder a esta sección');
      return;
    }
    loadEmployees();
  }, []);

  const loadEmployees = async () => {
    setLoading(true);
    try {
      const emps = await getAllEmployees();
      setEmployees(emps);
    } catch (error) {
      setError('Error cargando empleados');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEmployee = async () => {
    setError('');
    setSuccess('');

    // Validar campos
    if (!form.email || !form.displayName || !form.password) {
      setError('Completa todos los campos');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    if (form.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    setLoading(true);
    try {
      const newEmployee = await createUserWithRole(
        form.email,
        form.password,
        form.displayName,
        'employee'
      );

      setSuccess(`✓ Empleado ${form.displayName} creado exitosamente`);
      setForm({ email: '', displayName: '', password: '', confirmPassword: '' });
      setShowForm(false);

      // Recargar lista
      setTimeout(() => loadEmployees(), 1000);
    } catch (error) {
      let errorMsg = error.message;
      if (error.message.includes('email-already-in-use')) {
        errorMsg = 'Este email ya está registrado';
      } else if (error.message.includes('invalid-email')) {
        errorMsg = 'Email inválido';
      }
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (employeeId, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    try {
      await updateUserStatus(employeeId, newStatus);
      setSuccess(`✓ Estado actualizado a ${newStatus}`);
      loadEmployees();
    } catch (error) {
      setError('Error al cambiar estado');
    }
  };

  const avatarColors = ['#1e2a40', '#1a2e1a', '#2a2010', '#251a35', '#2a1a1a'];
  const getInitials = (name) => name.split(' ').map((n) => n[0]).join('').toUpperCase();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.appName}>Usuarios</Text>
          <Text style={styles.appSub}>Gestionar empleados</Text>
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
        {/* Mensajes */}
        {error ? <Text style={styles.errorMsg}>{error}</Text> : null}
        {success ? <Text style={styles.successMsg}>{success}</Text> : null}

        {/* Formulario para crear empleado */}
        {showForm ? (
          <View style={styles.form}>
            <Text style={styles.formTitle}>Crear nuevo empleado</Text>

            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="empleado@example.com"
              placeholderTextColor={colors.textHint}
              value={form.email}
              onChangeText={(text) => setForm({ ...form, email: text.toLowerCase() })}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!loading}
            />

            <Text style={styles.label}>Nombre completo</Text>
            <TextInput
              style={styles.input}
              placeholder="Nombre Apellido"
              placeholderTextColor={colors.textHint}
              value={form.displayName}
              onChangeText={(text) => setForm({ ...form, displayName: text })}
              editable={!loading}
            />

            <Text style={styles.label}>Contraseña</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.inputInner}
                placeholder="Mínimo 6 caracteres"
                placeholderTextColor={colors.textHint}
                value={form.password}
                onChangeText={(text) => setForm({ ...form, password: text })}
                secureTextEntry={!showPassword}
                editable={!loading}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((v) => !v)}
                style={styles.eyeBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={16}
                  color={colors.textHint}
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Confirmar contraseña</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.inputInner}
                placeholder="Repite la contraseña"
                placeholderTextColor={colors.textHint}
                value={form.confirmPassword}
                onChangeText={(text) => setForm({ ...form, confirmPassword: text })}
                secureTextEntry={!showConfirmPassword}
                editable={!loading}
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword((v) => !v)}
                style={styles.eyeBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={16}
                  color={colors.textHint}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.formActions}>
              {loading ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <>
                  <Button
                    label="Crear"
                    onPress={handleCreateEmployee}
                    variant="primary"
                    style={styles.btnCreate}
                  />
                  <Button
                    label="Cancelar"
                    onPress={() => setShowForm(false)}
                    variant="secondary"
                    style={styles.btnCancel}
                  />
                </>
              )}
            </View>
          </View>
        ) : (
          <Button
            label="+ Crear empleado"
            onPress={() => setShowForm(true)}
            variant="primary"
          />
        )}

        {/* Lista de empleados */}
        <Text style={styles.sectionLabel}>Empleados ({employees.length})</Text>

        {loading && !showForm ? (
          <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 20 }} />
        ) : employees.length === 0 ? (
          <Text style={styles.empty}>No hay empleados creados aún</Text>
        ) : (
          employees.map((emp, i) => (
            <View key={emp.id} style={styles.employeeCard}>
              <View style={styles.empLeft}>
                <Avatar
                  initials={getInitials(emp.displayName)}
                  size={44}
                  color={avatarColors[i % avatarColors.length]}
                />
                <View style={styles.empInfo}>
                  <Text style={styles.empName}>{emp.displayName}</Text>
                  <Text style={styles.empEmail}>{emp.email}</Text>
                  <Text
                    style={[
                      styles.empStatus,
                      emp.status === 'active' ? styles.statusActive : styles.statusInactive,
                    ]}
                  >
                    {emp.status === 'active' ? '● Activo' : '● Inactivo'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => handleToggleStatus(emp.id, emp.status)}
                style={[
                  styles.toggleBtn,
                  emp.status === 'active' ? styles.toggleActive : styles.toggleInactive,
                ]}
              >
                <Text style={styles.toggleLabel}>
                  {emp.status === 'active' ? 'Desactivar' : 'Activar'}
                </Text>
              </TouchableOpacity>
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
  body: { padding: 16, gap: 12 },
  errorMsg: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderLeftColor: colors.danger,
    borderLeftWidth: 3,
    color: colors.danger,
    padding: 12,
    borderRadius: 6,
    fontSize: 12,
  },
  successMsg: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderLeftColor: colors.success,
    borderLeftWidth: 3,
    color: colors.success,
    padding: 12,
    borderRadius: 6,
    fontSize: 12,
  },
  form: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 16,
    gap: 12,
  },
  formTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 4,
    marginTop: 4,
  },
  input: {
    backgroundColor: colors.background,
    borderRadius: 8,
    borderWidth: 0.5,
    borderColor: colors.border,
    padding: 10,
    fontSize: 13,
    color: colors.text,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 8,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  inputInner: {
    flex: 1,
    padding: 10,
    fontSize: 13,
    color: colors.text,
  },
  eyeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  formActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  btnCreate: { flex: 1 },
  btnCancel: { flex: 1 },
  sectionLabel: {
    fontSize: 10,
    color: colors.textHint,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 12,
  },
  empty: {
    fontSize: 12,
    color: colors.textHint,
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  employeeCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  empLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  empInfo: { flex: 1 },
  empName: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.text,
    marginBottom: 2,
  },
  empEmail: {
    fontSize: 11,
    color: colors.textHint,
    marginBottom: 4,
  },
  empStatus: {
    fontSize: 10,
    fontWeight: '500',
  },
  statusActive: { color: colors.success },
  statusInactive: { color: colors.warning },
  toggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 0.5,
  },
  toggleActive: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderColor: colors.success,
  },
  toggleInactive: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderColor: colors.primary,
  },
  toggleLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.text,
  },
});

export default UserManagementScreen;
