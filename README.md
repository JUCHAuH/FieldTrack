# FieldTrack

Aplicación móvil de control de asistencia y seguimiento GPS para equipos de trabajo en campo, construida con **React Native (Expo)** y **Firebase**.

Permite a los empleados registrar el inicio y fin de su jornada laboral con un solo toque, mientras el equipo administrativo visualiza en tiempo real quién está activo, su recorrido del día, kilómetros recorridos y paradas detectadas — todo desde un panel dedicado dentro de la misma app.

---

## Tabla de contenidos

- [Características](#características)
- [Stack tecnológico](#stack-tecnológico)
- [Arquitectura](#arquitectura)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Modelo de datos (Firestore)](#modelo-de-datos-firestore)
- [Puesta en marcha](#puesta-en-marcha)
- [Configuración de Firebase](#configuración-de-firebase)
- [Scripts disponibles](#scripts-disponibles)
- [Roadmap](#roadmap)
- [Licencia](#licencia)

---

## Características

### Vista empleado
- Inicio / fin de jornada con un solo botón, con cronómetro en vivo.
- Seguimiento GPS automático en **primer y segundo plano** mientras la jornada está activa.
- Recuperación de sesión: si la app se cierra o el dispositivo se reinicia, la jornada activa se restaura desde Firestore.
- Historial personal de jornadas con horas totales, días trabajados y promedio diario.

### Vista administrador
- **Dashboard** con empleados activos/inactivos del día y horas trabajadas en tiempo real.
- **Mapa en vivo** con la ubicación actual de cada empleado activo.
- **Detalle por empleado**: ruta del día sobre el mapa, kilómetros recorridos, paradas detectadas (>5 min en un radio de 50 m) y línea de tiempo con los puntos GPS registrados por hora.
- Navegador de fechas para revisar el reporte de cualquier día anterior, no solo el actual.
- **Historial general** de jornadas de todo el equipo, agrupado por día.
- **Gestión de usuarios**: alta de empleados, activar/desactivar cuentas, sin afectar la sesión del administrador.

### Seguridad y autenticación
- Autenticación con Firebase Auth y persistencia de sesión en `AsyncStorage`.
- Reglas de seguridad de Firestore basadas en roles (`admin` / `employee`), con acceso de lectura/escritura restringido por propietario.
- Mostrar/ocultar contraseña en todos los formularios de login y creación de usuarios.

---

## Stack tecnológico

| Categoría | Tecnología |
|---|---|
| Framework | [React Native](https://reactnative.dev/) 0.81 + [Expo SDK 54](https://expo.dev/) |
| Navegación | [React Navigation v7](https://reactnavigation.org/) (Stack + Bottom Tabs) |
| Backend | [Firebase](https://firebase.google.com/) — Authentication & Cloud Firestore |
| Geolocalización | `expo-location` + `expo-task-manager` (tracking en segundo plano) |
| Persistencia local | `@react-native-async-storage/async-storage` |
| Mapas | `react-native-maps` |
| Iconografía | `@expo/vector-icons` (Ionicons) |

---

## Arquitectura

```
┌─────────────────┐        ┌──────────────────────┐
│   App (Expo)     │        │       Firebase        │
│                  │        │                        │
│  AuthContext  ───┼───────▶│  Authentication        │
│  (sesión, rol)   │        │                        │
│                  │        │                        │
│  locationService─┼───────▶│  Firestore             │
│  (GPS fg/bg)     │        │   ├── users            │
│                  │        │   ├── sessions         │
│  sessionsService─┼───────▶│   └── locations        │
│  firebaseService │        │                        │
└─────────────────┘        └──────────────────────┘
```

El acceso a Firestore está gobernado por [`firestore.rules`](firestore.rules): cada usuario solo puede leer/escribir sus propios datos de `sessions` y `locations`; el rol `admin` tiene acceso de lectura a todos los registros para los paneles de seguimiento.

---

## Estructura del proyecto

```
FieldTrack/
├── App.js                      # Punto de entrada, inicialización de Firebase/admin demo
├── firestore.rules              # Reglas de seguridad de Firestore
├── app.json                      # Configuración de Expo (permisos, splash, íconos)
└── src/
    ├── components/
    │   ├── admin/                # EmployeeRow, StatTile
    │   ├── common/                # Button, Avatar
    │   └── employee/              # ClockCard
    ├── context/
    │   └── AuthContext.js         # Estado global de sesión y rol
    ├── navigation/
    │   ├── AppNavigator.js        # Enrutamiento según rol (admin / employee)
    │   ├── AdminNavigator.js       # Tabs: Dashboard, Mapa, Historial, Usuarios
    │   └── EmployeeNavigator.js    # Tabs: Inicio, Historial
    ├── screens/
    │   ├── auth/                  # LoginScreen
    │   ├── employee/              # HomeScreen, HistoryScreen
    │   └── admin/                 # DashboardScreen, MapScreen, EmployeeDetailScreen,
    │                               # HistoryScreen, UserManagementScreen
    ├── services/
    │   ├── firebaseConfig.js       # Inicialización de Firebase (app + persistencia)
    │   ├── userManagementService.js# Login, registro y CRUD de usuarios/roles
    │   ├── sessionsService.js      # Inicio/cierre de jornadas
    │   ├── firebaseService.js      # Guardado y suscripción a ubicaciones GPS
    │   ├── locationService.js      # Tracking GPS en primer y segundo plano
    │   └── storageService.js       # Persistencia local (AsyncStorage)
    ├── theme/
    │   └── colors.js               # Paleta de colores (dark mode)
    └── utils/
        └── date.js                 # Utilidades de fecha (zona horaria local)
```

---

## Modelo de datos (Firestore)

### `users`
| Campo | Tipo | Descripción |
|---|---|---|
| `uid` | string | UID de Firebase Auth |
| `email` | string | Correo del usuario |
| `displayName` | string | Nombre visible |
| `role` | string | `admin` \| `employee` |
| `status` | string | `active` \| `inactive` |
| `createdAt` / `lastLogin` | timestamp | Auditoría |

### `sessions`
| Campo | Tipo | Descripción |
|---|---|---|
| `userId` | string | Referencia al empleado |
| `startTime` / `endTime` | timestamp | Inicio y fin de jornada (`endTime: null` mientras está activa) |
| `durationMs` | number | Duración total una vez cerrada |
| `date` | string | Fecha local `YYYY-MM-DD` |

### `locations`
| Campo | Tipo | Descripción |
|---|---|---|
| `userId` | string | Referencia al empleado |
| `latitude` / `longitude` / `accuracy` | number | Coordenadas GPS |
| `timestamp` | timestamp | Momento del registro |
| `date` | string | Fecha local `YYYY-MM-DD`, usada para consultas sin índices compuestos |

---

## Puesta en marcha

### Requisitos previos
- Node.js 18+
- [Expo CLI](https://docs.expo.dev/get-started/installation/) (`npx expo`)
- Una app de Expo Go en tu dispositivo móvil, o un emulador Android/iOS
- Un proyecto de Firebase (ver siguiente sección)

### Instalación

```bash
git clone https://github.com/<tu-usuario>/fieldtrack.git
cd fieldtrack
npm install
```

### Ejecución en desarrollo

```bash
npx expo start
```

Escanea el código QR con Expo Go (Android/iOS) o presiona `a` / `i` para abrir en un emulador.

> El mapa en tiempo real (`react-native-maps`) y el tracking en segundo plano (`expo-task-manager`) requieren un build nativo o Expo Go en un dispositivo real — no están disponibles en la versión web.

---

## Configuración de Firebase

1. Crea un proyecto en la [consola de Firebase](https://console.firebase.google.com/).
2. Habilita **Authentication → Email/Password**.
3. Crea una base de datos **Cloud Firestore**.
4. Copia las credenciales de tu app web en `src/services/firebaseConfig.js`:

```js
const firebaseConfig = {
  apiKey: '...',
  authDomain: '...',
  projectId: '...',
  storageBucket: '...',
  messagingSenderId: '...',
  appId: '...',
};
```

5. Publica las reglas de seguridad incluidas en [`firestore.rules`](firestore.rules) desde **Firestore Database → Reglas**.

Al primer arranque, la app crea automáticamente un usuario administrador de demostración:

| Campo | Valor |
|---|---|
| Email | `admin@test.com` |
| Contraseña | `admin123` |

> ⚠️ Cambia o elimina estas credenciales antes de desplegar a producción.

---

## Scripts disponibles

| Comando | Descripción |
|---|---|
| `npm start` | Inicia el servidor de desarrollo de Expo |
| `npm run android` | Abre la app en un emulador/dispositivo Android |
| `npm run ios` | Abre la app en un simulador/dispositivo iOS |
| `npm run web` | Ejecuta la app en el navegador (sin mapa ni tracking en segundo plano) |

---

## Roadmap

- [ ] Notificaciones push al iniciar/finalizar jornada
- [ ] Exportación de reportes diarios a PDF/Excel
- [ ] Geocercas (alertas al entrar/salir de zonas definidas)
- [ ] Build firmado con EAS para distribución (Android/iOS)

---

## Licencia

Distribuido bajo la licencia MIT. Ver [LICENSE](LICENSE) para más información.
