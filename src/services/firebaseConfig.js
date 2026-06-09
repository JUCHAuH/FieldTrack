import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCCxjrhkzR6IbgPV9B0sw0l6flo5RwESng',
  authDomain: 'fieldtrack-42f7c.firebaseapp.com',
  projectId: 'fieldtrack-42f7c',
  storageBucket: 'fieldtrack-42f7c.firebasestorage.app',
  messagingSenderId: '473909038018',
  appId: '1:473909038018:web:6d473fc1c9d099d7e2245b',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

export default app;
