import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

const usarEmuladores = import.meta.env.VITE_USE_EMULATORS === 'true';

const config = usarEmuladores
  ? {
      // Un projectId que empieza con "demo-" no necesita un proyecto real de Firebase.
      apiKey: 'demo-key',
      authDomain: 'demo-pasalista.firebaseapp.com',
      projectId: 'demo-pasalista',
      appId: 'demo-app',
    }
  : {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    };

export const app = initializeApp(config);

/**
 * La sesión se guarda en IndexedDB: queda iniciada hasta cerrar sesión, también sin conexión.
 * Sin popupRedirectResolver no se carga el script de Google (sólo usamos email y contraseña).
 */
export const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
auth.languageCode = 'es';

/**
 * Caché persistente: todo lo leído queda en el dispositivo y las escrituras sin conexión
 * se encolan y se envían solas cuando vuelve la conexión.
 */
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  ignoreUndefinedProperties: true,
});

if (usarEmuladores) {
  const host = import.meta.env.VITE_EMULATOR_HOST || '127.0.0.1';
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, host, 8080);
}
