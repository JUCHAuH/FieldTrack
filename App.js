import 'react-native-gesture-handler';
import './src/services/locationService';
import React, { useEffect } from 'react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { secondaryAuth } from './src/services/firebaseConfig';
import { AuthProvider } from './src/context/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';

const ADMIN_EMAIL = 'admin@test.com';
const ADMIN_PASS = 'admin123';

// Crea el usuario admin demo en Firebase Auth la primera vez que corre la app
// (si ya existe, "email-already-in-use" se ignora). Su perfil en Firestore
// (users/{uid}, role: 'admin') se crea solo en el primer login, vía el
// auto-registro de loginUser en userManagementService — escribir el doc aquí
// fallaría con permission-denied porque en este punto nadie está autenticado
// en la app principal (secondaryAuth es una instancia aparte).
const seedAdmin = async () => {
  try {
    await createUserWithEmailAndPassword(secondaryAuth, ADMIN_EMAIL, ADMIN_PASS);
  } catch (e) {
    if (!e.code?.includes('email-already-in-use')) {
      console.warn('[seed] admin creation failed:', e.message);
    }
  }
};

export default function App() {
  useEffect(() => { seedAdmin(); }, []);

  return (
    <AuthProvider>
      <AppNavigator />
    </AuthProvider>
  );
}
