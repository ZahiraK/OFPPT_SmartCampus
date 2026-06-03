/**
 * Importe les 19 stagiaires dans Firestore (collection `students`).
 *
 * Prérequis :
 * - Utilisateur Firebase Auth créé (ex. karim.bennani@cmc.ma)
 * - Règles Firestore : allow write if request.auth != null
 *
 * Usage :
 *   node import-students.js
 *   node import-students.js karim.bennani@cmc.ma votre_mot_de_passe
 */

import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyD5o7o8n0920XNdI4KdfHrbEN7KwIQqbLg',
  authDomain: 'cmc-campus-da654.firebaseapp.com',
  projectId: 'cmc-campus-da654',
  storageBucket: 'cmc-campus-da654.firebasestorage.app',
  messagingSenderId: '633061903021',
  appId: '1:633061903021:web:1012c0e439a124dd615424',
};

const GROUPE = 'Digital-groupe1';

const stagiaires = [
  { id: 'stag-001', prenom: 'Youssef', nom: 'El Amrani', email: 'youssef.elamrani@cmc.ma' },
  { id: 'stag-002', prenom: 'Aya', nom: 'Aoulad Ahmidou', email: 'aya.aouladahmidou@icloud.com' },
  { id: 'stag-003', prenom: 'Zahira', nom: 'Ktaib', email: 'zahira.ktaib@gmail.com' },
  { id: 'stag-004', prenom: 'Aya', nom: 'El Ouhabi', email: 'aya.elouhabi@gmail.com' },
  { id: 'stag-005', prenom: 'Omar', nom: 'Benali', email: 'omar.benali@gmail.com' },
  { id: 'stag-006', prenom: 'Fatima', nom: 'Zahra Idrissi', email: 'fatima.idrissi@gmail.com' },
  { id: 'stag-007', prenom: 'Karim', nom: 'Moussaoui', email: 'karim.moussaoui@gmail.com' },
  { id: 'stag-008', prenom: 'Salma', nom: 'Benhaddou', email: 'salma.benhaddou@gmail.com' },
  { id: 'stag-009', prenom: 'Hamza', nom: 'Tazi', email: 'hamza.tazi@gmail.com' },
  { id: 'stag-010', prenom: 'Nadia', nom: 'Lahlou', email: 'nadia.lahlou@gmail.com' },
  { id: 'stag-011', prenom: 'Yassine', nom: 'Cherkaoui', email: 'yassine.cherkaoui@gmail.com' },
  { id: 'stag-012', prenom: 'Meriem', nom: 'Bouzidi', email: 'meriem.bouzidi@gmail.com' },
  { id: 'stag-013', prenom: 'Anas', nom: 'Alaoui', email: 'anas.alaoui@gmail.com' },
  { id: 'stag-014', prenom: 'Hajar', nom: 'Bennani', email: 'hajar.bennani@gmail.com' },
  { id: 'stag-015', prenom: 'Iliass', nom: 'Rochdi', email: 'iliass.rochdi@gmail.com' },
  { id: 'stag-016', prenom: 'Zineb', nom: 'Mansouri', email: 'zineb.mansouri@gmail.com' },
  { id: 'stag-017', prenom: 'Mehdi', nom: 'Ouazzani', email: 'mehdi.ouazzani@gmail.com' },
  { id: 'stag-018', prenom: 'Rim', nom: 'Filali', email: 'rim.filali@gmail.com' },
  { id: 'stag-019', prenom: 'Bilal', nom: 'Sabir', email: 'bilal.sabir@gmail.com' },
];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function importStudents() {
  const email = process.argv[2] || process.env.FIREBASE_IMPORT_EMAIL || 'karim.bennani@cmc.ma';
  const password = process.argv[3] || process.env.FIREBASE_IMPORT_PASSWORD || 'demo123';

  console.log(`Connexion Firebase Auth (${email})…`);
  await signInWithEmailAndPassword(auth, email, password);
  console.log('Connecté.\n');

  for (const s of stagiaires) {
    await setDoc(
      doc(db, 'students', s.id),
      {
        prenom: s.prenom,
        nom: s.nom,
        groupe: GROUPE,
        email: s.email,
        photoURL: '',
        embedding: [],
        totalAbsences: 0,
        absencesNonJustifiees: 0,
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
    console.log(`✅ ${s.prenom} ${s.nom} importé (${s.id})`);
  }

  console.log('\n🎉 19 stagiaires importés dans students/ (groupe: Digital-groupe1)');
  process.exit(0);
}

importStudents().catch((err) => {
  console.error('❌ Erreur:', err.message || err);
  console.error('\nVérifiez : Auth Email activé, utilisateur créé, règles Firestore (auth != null).');
  process.exit(1);
});
