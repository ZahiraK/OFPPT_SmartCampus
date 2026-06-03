/**
 * Upload des photos vers Cloudinary + mise à jour photoURL dans Firestore.
 *
 * 1. Créer le dossier : photos/
 * 2. Nommer les fichiers : stag-001.jpg, stag-002.png, etc. (même id que Firestore)
 * 3. Lancer :
 *    npm run upload-photos
 *    node upload-student-photos.js karim.bennani@cmc.ma demo123
 */

import { readFileSync, existsSync, readdirSync } from 'fs';
import { join, extname } from 'path';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';

function loadEnvFile() {
  const path = '.env';
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^\s*([^#=]+)=(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[m[1].trim()] = v;
  }
  return out;
}

const env = { ...loadEnvFile(), ...process.env };
const CLOUD = env.VITE_CLOUDINARY_CLOUD_NAME;
const PRESET = env.VITE_CLOUDINARY_UPLOAD_PRESET;

const firebaseConfig = {
  apiKey: 'AIzaSyD5o7o8n0920XNdI4KdfHrbEN7KwIQqbLg',
  authDomain: 'cmc-campus-da654.firebaseapp.com',
  projectId: 'cmc-campus-da654',
  storageBucket: 'cmc-campus-da654.firebasestorage.app',
  messagingSenderId: '633061903021',
  appId: '1:633061903021:web:1012c0e439a124dd615424',
};

const PHOTOS_DIR = env.PHOTOS_DIR || 'photos';
const ALLOWED = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function uploadToCloudinary(filePath, studentId) {
  const buffer = readFileSync(filePath);
  const ext = extname(filePath).toLowerCase() || '.jpg';
  const mime =
    ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mime }), `${studentId}${ext}`);
  form.append('upload_preset', PRESET);
  form.append('folder', 'cmc/students');
  form.append('public_id', studentId);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, {
    method: 'POST',
    body: form,
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }

  const data = await res.json();
  return data.secure_url;
}

async function main() {
  if (!CLOUD || !PRESET) {
    console.error('❌ Définissez VITE_CLOUDINARY_CLOUD_NAME et VITE_CLOUDINARY_UPLOAD_PRESET dans .env');
    process.exit(1);
  }

  if (!existsSync(PHOTOS_DIR)) {
    console.error(`❌ Créez le dossier "${PHOTOS_DIR}/" et placez stag-001.jpg, stag-002.jpg, …`);
    process.exit(1);
  }

  const files = readdirSync(PHOTOS_DIR).filter((f) => ALLOWED.has(extname(f).toLowerCase()));
  if (!files.length) {
    console.error(`❌ Aucune image (.jpg/.png/.webp) dans ${PHOTOS_DIR}/`);
    process.exit(1);
  }

  const email = process.argv[2] || 'karim.bennani@cmc.ma';
  const password = process.argv[3] || 'demo123';

  console.log(`Cloudinary: ${CLOUD} | preset: ${PRESET}`);
  console.log(`Connexion Firebase (${email})…`);
  await signInWithEmailAndPassword(auth, email, password);

  for (const file of files) {
    const studentId = file.replace(/\.[^.]+$/, '');
    const filePath = join(PHOTOS_DIR, file);

    try {
      const photoURL = await uploadToCloudinary(filePath, studentId);
      await updateDoc(doc(db, 'students', studentId), { photoURL });
      console.log(`✅ ${studentId} → ${photoURL}`);
    } catch (e) {
      console.error(`❌ ${studentId}:`, e.message || e);
    }
  }

  console.log('\n🎉 Terminé. Vérifiez Firestore → students → photoURL');
  process.exit(0);
}

main().catch((err) => {
  console.error('❌', err.message || err);
  process.exit(1);
});
