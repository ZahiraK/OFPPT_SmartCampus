import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: 'AIzaSyD5o7o8n0920XNdI4KdfHrbEN7KwIQqbLg',
  authDomain: 'cmc-campus-da654.firebaseapp.com',
  projectId: 'cmc-campus-da654',
  storageBucket: 'cmc-campus-da654.firebasestorage.app',
  messagingSenderId: '633061903021',
  appId: '1:633061903021:web:1012c0e439a124dd615424',
  measurementId: 'G-TTVYNDN9V4',
};

/**
 * Mode démo : connexion locale sans Firebase Auth (demo123, etc.).
 * - VITE_DEMO_MODE=true  → toujours démo
 * - VITE_DEMO_MODE=false → toujours Firebase
 * - non défini en dev    → démo par défaut (npm run dev)
 */
export const isDemoMode =
  import.meta.env.VITE_DEMO_MODE === 'true' ||
  (import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE !== 'false');

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
