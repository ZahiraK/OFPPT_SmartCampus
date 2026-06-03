import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: 'REPLACE',
  authDomain: 'REPLACE',
  projectId: 'cmc-smartcampus',
  storageBucket: 'REPLACE',
  messagingSenderId: 'REPLACE',
  appId: 'REPLACE',
};

export const isDemoMode = firebaseConfig.apiKey === 'REPLACE';

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
