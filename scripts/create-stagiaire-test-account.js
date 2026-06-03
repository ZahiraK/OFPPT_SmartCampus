/**
 * Crée le compte Firebase Auth + users/{uid} pour tester les notifications d'absence.
 * Lié à students/stag-005 (Omar Benali — pas Aya / Zahira).
 *
 *   npm run create-stagiaire-test
 */

import { config as loadDotenv } from 'dotenv';
import { readFileSync, existsSync } from 'fs';
import admin from 'firebase-admin';

loadDotenv();

const SA = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './firebase-service-account.json';

const ACCOUNT = {
  email: 'omar.test@cmc.ma',
  password: 'demo123',
  displayName: 'Omar Benali',
  stagiaireId: 'stag-005',
  groupeId: 'grp-fil-digital-dev-1',
  filiereId: 'fil-digital-dev',
  poleId: 'pole-digital',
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
    role: 'stagiaire',
    stagiaireId: ACCOUNT.stagiaireId,
    groupeId: ACCOUNT.groupeId,
    filiereId: ACCOUNT.filiereId,
    poleId: ACCOUNT.poleId,
  },
  { merge: true }
);

console.log(`✅ Firestore users/${user.uid} → stagiaireId: ${ACCOUNT.stagiaireId}`);
console.log('\n📱 Connexion app :');
console.log(`   Email        : ${ACCOUNT.email}`);
console.log(`   Mot de passe : ${ACCOUNT.password}`);
console.log(`   Rôle         : Stagiaire`);
console.log('\nMarquez Omar Benali (stag-005) absent, puis connectez-vous et ouvrez la cloche.');
