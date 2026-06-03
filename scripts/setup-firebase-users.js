/**
 * Crée/met à jour users/{Auth UID} avec le bon rôle pour les comptes Firebase Auth.
 * À lancer une fois après avoir créé les users dans Authentication.
 *
 * node scripts/setup-firebase-users.js
 */

import { config as loadDotenv } from 'dotenv';
import { readFileSync, existsSync } from 'fs';
import admin from 'firebase-admin';

loadDotenv();

const SA = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './firebase-service-account.json';

const PROFILES = [
  { email: 'karim.bennani@cmc.ma', role: 'formateur', displayName: 'Karim Bennani', poleId: 'pole-digital' },
  {
    email: 'youssef.elamrani@cmc.ma',
    role: 'stagiaire',
    displayName: 'Youssef El Amrani',
    poleId: 'pole-digital',
    stagiaireId: 'stag-001',
  },
  {
    email: 'omar.test@cmc.ma',
    role: 'stagiaire',
    displayName: 'Omar Benali',
    poleId: 'pole-digital',
    stagiaireId: 'stag-005',
    groupeId: 'grp-fil-digital-dev-1',
    filiereId: 'fil-digital-dev',
  },
  { email: 'admin@cmc.ma', role: 'admin', displayName: 'Admin CMC' },
  { email: 'chef.digital@cmc.ma', role: 'chefpole', displayName: 'Chef Pôle Digital', poleId: 'pole-digital' },
  { email: 'gestionnaire@cmc.ma', role: 'gestionnaire', displayName: 'Gestionnaire CMC' },
];

if (!existsSync(SA)) {
  console.error('❌ firebase-service-account.json manquant');
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert(JSON.parse(readFileSync(SA, 'utf8'))),
});

const auth = admin.auth();
const db = admin.firestore();

for (const p of PROFILES) {
  try {
    const user = await auth.getUserByEmail(p.email);
    await db.collection('users').doc(user.uid).set(
      {
        uid: user.uid,
        email: p.email,
        displayName: p.displayName,
        role: p.role,
        ...(p.poleId ? { poleId: p.poleId } : {}),
        ...(p.stagiaireId ? { stagiaireId: p.stagiaireId } : {}),
        ...(p.groupeId ? { groupeId: p.groupeId } : {}),
        ...(p.filiereId ? { filiereId: p.filiereId } : {}),
      },
      { merge: true }
    );
    console.log(`✅ ${p.email} → role: ${p.role} (uid: ${user.uid})`);
  } catch (e) {
    console.warn(`⚠️  ${p.email} : ${e.message} — créez le compte dans Firebase Auth d'abord`);
  }
}

console.log('\n🎉 Terminé. Reconnectez-vous dans l\'app.');
