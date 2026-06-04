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

/** false = Auth + Firestore + Storage réels (projet cmc-campus-da654) */
export const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
