import 'react-native-gesture-handler';
import './src/services/locationService';
import React, { useEffect } from 'react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc, Timestamp } from 'firebase/firestore';
import { secondaryAuth, db } from './src/services/firebaseConfig';
import { AuthProvider } from './src/context/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';

const ADMIN_EMAIL = 'admin@test.com';
const ADMIN_PASS = 'admin123';

// Crea el admin demo la primera vez que corre la app.
// Si ya existe (email-already-in-use) lo ignora silenciosamente.
const seedAdmin = async () => {
  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, ADMIN_EMAIL, ADMIN_PASS);
    await setDoc(doc(db, 'users', cred.user.uid), {
      uid: cred.user.uid,
      email: ADMIN_EMAIL,
      displayName: 'Admin',
      role: 'admin',
      createdAt: Timestamp.now(),
      status: 'active',
      lastLogin: null,
    });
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
