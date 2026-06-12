import { initializeApp } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: 'AIzaSyCCxjrhkzR6IbgPV9B0sw0l6flo5RwESng',
  authDomain: 'fieldtrack-42f7c.firebaseapp.com',
  projectId: 'fieldtrack-42f7c',
  storageBucket: 'fieldtrack-42f7c.firebasestorage.app',
  messagingSenderId: '473909038018',
  appId: '1:473909038018:web:6d473fc1c9d099d7e2245b',
};

const app = initializeApp(firebaseConfig);

// initializeAuth con persistencia en AsyncStorage — la sesión sobrevive reinicios de la app
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage),
});
export const db = getFirestore(app);

// Segunda instancia solo para crear usuarios sin afectar la sesión activa del admin.
// createUserWithEmailAndPassword auto-autentica al nuevo usuario — con la app secundaria
// eso ocurre en un contexto aislado y no toca auth del admin.
const secondaryApp = initializeApp(firebaseConfig, 'secondary');
export const secondaryAuth = getAuth(secondaryApp);

export default app;
