/**
 * ARCHIVO DE INICIALIZACIÓN PARA FIRESTORE
 * 
 * Este archivo contiene instrucciones para crear el usuario ADMIN inicial
 * y la estructura de datos en Firestore.
 * 
 * INSTRUCCIONES:
 * 1. Desde la pantalla de Login, crea el primer usuario admin manualmente
 *    Email: admin@fieldtrack.com
 *    Contraseña: Admin123! (cambiar después)
 * 
 * 2. O ejecuta esta función desde la consola de Firebase:
 *    - Ve a console.firebase.google.com
 *    - Abre la consola de desarrollador del navegador (F12)
 *    - Copia y pega el código abajo
 */

import { createUserWithRole } from './userManagementService';

/**
 * Crear usuario admin inicial
 * Ejecutar una sola vez
 */
export const initializeAdminUser = async () => {
  try {
    const adminUser = await createUserWithRole(
      'admin@fieldtrack.com',
      'Admin123!', // Cambiar después en Firebase Console
      'Administrador',
      'admin'
    );
    console.log('✅ Admin user created:', adminUser);
    return adminUser;
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    throw error;
  }
};

/**
 * Crear usuarios de ejemplo (empleados)
 */
export const createExampleEmployees = async () => {
  const employees = [
    {
      email: 'carlos@fieldtrack.com',
      password: 'Employee123!',
      displayName: 'Carlos García',
      role: 'employee',
    },
    {
      email: 'maria@fieldtrack.com',
      password: 'Employee123!',
      displayName: 'María López',
      role: 'employee',
    },
    {
      email: 'roberto@fieldtrack.com',
      password: 'Employee123!',
      displayName: 'Roberto Vera',
      role: 'employee',
    },
  ];

  for (const emp of employees) {
    try {
      const result = await createUserWithRole(
        emp.email,
        emp.password,
        emp.displayName,
        emp.role
      );
      console.log(`✅ Employee created: ${emp.displayName}`);
    } catch (error) {
      console.error(`❌ Error creating ${emp.displayName}:`, error.message);
    }
  }
};

/**
 * ESTRUCTURA DE FIRESTORE CREADA AUTOMÁTICAMENTE:
 * 
 * Colección: users
 * ├── Document: {uid del usuario}
 * │   ├── uid (string)
 * │   ├── email (string)
 * │   ├── displayName (string)
 * │   ├── role (string: 'admin' | 'employee')
 * │   ├── status (string: 'active' | 'inactive')
 * │   ├── createdAt (timestamp)
 * │   └── lastLogin (timestamp)
 * 
 * Colección: locations
 * ├── Document: {auto-generado}
 * │   ├── userId (string)
 * │   ├── latitude (number)
 * │   ├── longitude (number)
 * │   ├── accuracy (number)
 * │   └── timestamp (timestamp)
 */

export default {
  initializeAdminUser,
  createExampleEmployees,
};
