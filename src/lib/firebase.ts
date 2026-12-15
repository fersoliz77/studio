'use client';

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, type Firestore } from 'firebase/firestore';

// Configuración web de Firebase: es pública por diseño. Lo que protege los datos
// son las reglas de Firestore (firestore.rules.template).
const config = {
  apiKey: 'AIzaSyD3CVApWCahTX5MO50i8A4pWTUGDvQb8Ec',
  authDomain: 'portfolio-pro-7y54a.firebaseapp.com',
  projectId: 'portfolio-pro-7y54a',
  storageBucket: 'portfolio-pro-7y54a.firebasestorage.app',
  messagingSenderId: '789103918619',
  appId: '1:789103918619:web:6132eac39f6d8324d782be',
};

// Con NEXT_PUBLIC_FIREBASE_EMULATORS=1 todo va a los emuladores locales (npm run emulators).
const useEmulators = process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === '1';

let cache: { app: FirebaseApp; auth: Auth; db: Firestore } | null = null;

export function firebase() {
  if (cache) return cache;
  const app = getApps().length
    ? getApp()
    : initializeApp(useEmulators ? { ...config, projectId: 'demo-portal' } : config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (useEmulators) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  cache = { app, auth, db };
  return cache;
}
