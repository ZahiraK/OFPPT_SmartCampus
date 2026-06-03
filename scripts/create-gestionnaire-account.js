/**
 * Crée le compte Firebase Auth + users/{uid} pour le rôle gestionnaire.
 *
 *   npm run create-gestionnaire
 */

import { config as loadDotenv } from 'dotenv';
import { readFileSync, existsSync } from 'fs';
import admin from 'firebase-admin';

loadDotenv();

const SA = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './firebase-service-account.json';

const ACCOUNT = {
  email: 'gestionnaire@cmc.ma',
  password: 'demo123',
  displayName: 'Gestionnaire CMC',
  role: 'gestionnaire',
};

if (!existsSync(SA)) {
  console.error('❌ firebase-service-account.json manquant');
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert(JSON.parse(readFileSync(SA, 'utf8'))),
});

const auth = admin.auth();
const db = admin.firestore();

let user;
try {
  user = await auth.getUserByEmail(ACCOUNT.email);
  console.log(`ℹ️  Compte Auth existant : ${ACCOUNT.email} (uid: ${user.uid})`);
} catch {
  user = await auth.createUser({
    email: ACCOUNT.email,
    password: ACCOUNT.password,
    displayName: ACCOUNT.displayName,
  });
  console.log(`✅ Compte Auth créé : ${ACCOUNT.email} (uid: ${user.uid})`);
}

await db.collection('users').doc(user.uid).set(
  {
    uid: user.uid,
    email: ACCOUNT.email,
    displayName: ACCOUNT.displayName,
    role: ACCOUNT.role,
  },
  { merge: true }
);

console.log(`✅ Firestore users/${user.uid} → role: gestionnaire`);
console.log('\n📱 Connexion app :');
console.log(`   Email        : ${ACCOUNT.email}`);
console.log(`   Mot de passe : ${ACCOUNT.password}`);
console.log(`   Rôle         : Gestionnaire`);
console.log('\n📋 Cloche : notifications « Nouveau justificatif » (targetRole gestionnaire)');
console.log('📋 Menu   : Justificatifs absences → /gestionnaire/justifications');
