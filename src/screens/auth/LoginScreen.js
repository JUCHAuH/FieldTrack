import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import colors from '../../theme/colors';

const LoginScreen = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Completa todos los campos');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (e) {
      let errorMsg = 'Error al iniciar sesión';
      if (e.code === 'auth/user-not-found') {
        errorMsg = 'El usuario no existe';
      } else if (e.code === 'auth/wrong-password') {
        errorMsg = 'Contraseña incorrecta';
      } else if (e.code === 'auth/invalid-email') {
        errorMsg = 'Email inválido';
      } else if (e.code === 'auth/too-many-requests') {
        errorMsg = 'Demasiados intentos. Intenta más tarde';
      } else if (e.message) {
        errorMsg = e.message;
      }
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.inner}>
        <Text style={styles.appName}>FieldTrack</Text>
        <Text style={styles.subtitle}>Sistema de control de asistencia</Text>

        <View style={styles.form}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="tu.email@example.com"
            placeholderTextColor={colors.textHint}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            editable={!loading}
          />

          <Text style={styles.label}>Contraseña</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.inputInner}
              placeholder="Ingresa tu contraseña"
              placeholderTextColor={colors.textHint}
              value={password}
              onChangeText={setPassword}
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
                size={18}
                color={colors.textHint}
              />
            </TouchableOpacity>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          {loading ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} />
          ) : (
            <Button label="Ingresar" onPress={handleLogin} style={styles.btn} />
          )}

          <Text style={styles.hint}>
            Demo: admin@test.com / admin123
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
  appName: {
    fontSize: 36,
    fontWeight: '500',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textHint,
    textAlign: 'center',
    marginBottom: 48,
  },
  form: { gap: 8 },
  label: { fontSize: 13, color: colors.textMuted, marginBottom: 4, marginTop: 8 },
  input: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: colors.border,
    padding: 14,
    fontSize: 15,
    color: colors.text,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  inputInner: {
    flex: 1,
    padding: 14,
    fontSize: 15,
    color: colors.text,
  },
  eyeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  error: { fontSize: 12, color: colors.danger, textAlign: 'center', marginTop: 8 },
  btn: { marginTop: 24 },
  hint: { fontSize: 11, color: colors.textHint, textAlign: 'center', marginTop: 20 },
});

export default LoginScreen;
