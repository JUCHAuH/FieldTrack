import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  query,
  where,
  getDocs,
  updateDoc,
  deleteDoc,
  Timestamp,
} from 'firebase/firestore';
import { auth, secondaryAuth, db } from './firebaseConfig';

/**
 * Crear nuevo usuario con rol y datos adicionales
 */
export const createUserWithRole = async (email, password, displayName, role) => {
  try {
    // Usar secondaryAuth para no cerrar la sesión del admin
    const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    const user = userCredential.user;

    // Crear documento en Firestore con datos adicionales
    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      email: user.email,
      displayName,
      role, // 'admin' o 'employee'
      createdAt: Timestamp.now(),
      status: 'active',
      lastLogin: null,
    });

    return { uid: user.uid, email, displayName, role };
  } catch (error) {
    console.error('Error creating user:', error);
    throw new Error(error.message);
  }
};

/**
 * Login con email y contraseña
 */
export const loginUser = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    const userDocRef = doc(db, 'users', user.uid);
    let userDoc = await getDoc(userDocRef);

    if (!userDoc.exists()) {
      // Perfil no existe: usuario creado en Firebase Console sin pasar por createUserWithRole.
      // Auto-crear el perfil. El rol admin se infiere si el email coincide.
      const inferredRole = email.toLowerCase() === 'admin@test.com' ? 'admin' : 'employee';
      await setDoc(userDocRef, {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName ?? email.split('@')[0],
        role: inferredRole,
        createdAt: Timestamp.now(),
        status: 'active',
        lastLogin: Timestamp.now(),
      });
      userDoc = await getDoc(userDocRef);
    } else {
      await updateDoc(userDocRef, { lastLogin: Timestamp.now() });
    }

    const userData = userDoc.data();
    return {
      uid: user.uid,
      email: userData.email,
      displayName: userData.displayName,
      role: userData.role,
      status: userData.status,
    };
  } catch (error) {
    console.error('Error logging in:', error);
    throw new Error(error.message);
  }
};

/**
 * Logout
 */
export const logoutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Error logging out:', error);
    throw new Error(error.message);
  }
};

/**
 * Obtener usuario actual desde Firestore
 */
export const getCurrentUserData = async (uid) => {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      return userDoc.data();
    }
    return null;
  } catch (error) {
    console.error('Error getting user data:', error);
    return null;
  }
};

/**
 * Obtener todos los empleados (solo admin)
 */
export const getAllEmployees = async () => {
  try {
    const q = query(collection(db, 'users'), where('role', '==', 'employee'));
    const querySnapshot = await getDocs(q);
    const employees = [];
    querySnapshot.forEach((doc) => {
      employees.push({ id: doc.id, ...doc.data() });
    });
    return employees;
  } catch (error) {
    console.error('Error getting employees:', error);
    return [];
  }
};

/**
 * Actualizar rol de usuario (solo admin)
 */
export const updateUserRole = async (uid, newRole) => {
  try {
    await updateDoc(doc(db, 'users', uid), {
      role: newRole,
    });
  } catch (error) {
    console.error('Error updating user role:', error);
    throw new Error(error.message);
  }
};

/**
 * Cambiar estado de usuario (active/inactive)
 */
export const updateUserStatus = async (uid, status) => {
  try {
    await updateDoc(doc(db, 'users', uid), {
      status,
    });
  } catch (error) {
    console.error('Error updating user status:', error);
    throw new Error(error.message);
  }
};

/**
 * Eliminar usuario (solo admin)
 */
export const deleteUserAccount = async (uid) => {
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    console.error('Error deleting user:', error);
    throw new Error(error.message);
  }
};
