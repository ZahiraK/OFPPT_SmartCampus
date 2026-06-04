/**
 * Import automatique élèves : Excel + photos locales → Cloudinary → Firestore
 *
 * Usage:
 *   npm install
 *   npm run create-excel-template   (optionnel — génère data/eleves.xlsx)
 *   npm run importStudents
 *
 * Variables (.env ou environnement) :
 *   FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json
 *   CLOUDINARY_CLOUD_NAME=dd2ir8pps
 *   CLOUDINARY_API_KEY=...
 *   CLOUDINARY_API_SECRET=...        (recommandé)
 *   CLOUDINARY_UPLOAD_PRESET=cmc campus   (si upload unsigned sans secret)
 *   EXCEL_PATH=data/eleves.xlsx
 *   PHOTOS_DIR=photos
 */

import { existsSync, readFileSync, readdirSync } from 'fs';
import { join, extname } from 'path';
import { config as loadDotenv } from 'dotenv';
import admin from 'firebase-admin';
import { v2 as cloudinary } from 'cloudinary';
import XLSX from 'xlsx';

loadDotenv();

const env = process.env;

const EXCEL_PATH = env.EXCEL_PATH || 'data/eleves.xlsx';
const PHOTOS_DIR = env.PHOTOS_DIR || 'photos';
const FIREBASE_SA =
  env.FIREBASE_SERVICE_ACCOUNT_PATH ||
  (existsSync('./firebase-service-account.json')
    ? './firebase-service-account.json'
    : './firebase-service-account.json.json');
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

// ─── Firebase Admin ──────────────────────────────────────────────────────────

function initFirebase() {
  if (!existsSync(FIREBASE_SA)) {
    throw new Error(
      `Fichier service account introuvable : ${FIREBASE_SA}\n` +
        'Firebase Console → Paramètres projet → Comptes de service → Générer une nouvelle clé privée'
    );
  }
  const serviceAccount = JSON.parse(readFileSync(FIREBASE_SA, 'utf8'));
  if (!admin.apps.length) {
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  }
  return admin.firestore();
}

// ─── Cloudinary ──────────────────────────────────────────────────────────────

function initCloudinary() {
  const cloud_name = env.CLOUDINARY_CLOUD_NAME || env.VITE_CLOUDINARY_CLOUD_NAME;
  const api_key = env.CLOUDINARY_API_KEY;
  const api_secret = env.CLOUDINARY_API_SECRET;
  const upload_preset = env.CLOUDINARY_UPLOAD_PRESET || env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!cloud_name) {
    throw new Error('CLOUDINARY_CLOUD_NAME manquant dans .env');
  }

  const config = { cloud_name };
  if (api_key && api_secret) {
    config.api_key = api_key;
    config.api_secret = api_secret;
  }
  cloudinary.config(config);

  return { cloud_name, upload_preset, useSigned: Boolean(api_key && api_secret) };
}

/**
 * Upload une photo vers Cloudinary (dossier "students").
 * @returns {Promise<string>} secure_url
 */
async function uploadPhotoToCloudinary(filePath, studentId, cloudOpts) {
  const options = {
    folder: 'students',
    public_id: studentId,
    overwrite: true,
    resource_type: 'image',
  };

  if (!cloudOpts.useSigned && cloudOpts.upload_preset) {
    options.upload_preset = cloudOpts.upload_preset;
  }

  const result = await cloudinary.uploader.upload(filePath, options);
  return result.secure_url;
}

// ─── Excel ───────────────────────────────────────────────────────────────────

/**
 * Lit le fichier Excel et retourne les lignes élèves.
 * Colonnes attendues : id, nom, classe, email (optionnel)
 */
function readStudentsFromExcel(filePath) {
  if (!existsSync(filePath)) {
    throw new Error(`Fichier Excel introuvable : ${filePath}\nLancez : npm run create-excel-template`);
  }

  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });

  const students = [];
  for (const row of rows) {
    const id = String(row.id ?? row.ID ?? '').trim();
    const nom = String(row.nom ?? row.Nom ?? '').trim();
    const classe = String(row.classe ?? row.Classe ?? row.groupe ?? '').trim();
    const email = String(row.email ?? row.Email ?? '').trim();

    if (!id || !nom) {
      console.warn('⚠️  Ligne ignorée (id ou nom manquant) :', row);
      continue;
    }

    students.push({ id, nom, classe, email });
  }

  return students;
}

// ─── Photos locales ──────────────────────────────────────────────────────────

/** Cherche photos/{id}.jpg|.jpeg|.png|.webp */
function findPhotoPath(studentId) {
  if (!existsSync(PHOTOS_DIR)) return null;

  for (const ext of ['.jpg', '.jpeg', '.png', '.webp', '.avif']) {
    const p = join(PHOTOS_DIR, `${studentId}${ext}`);
    if (existsSync(p)) return p;
  }

  // Recherche insensible à la casse
  const files = readdirSync(PHOTOS_DIR);
  const lower = studentId.toLowerCase();
  for (const f of files) {
    const base = f.replace(/\.[^.]+$/, '').toLowerCase();
    if (base === lower && IMAGE_EXT.has(extname(f).toLowerCase())) {
      return join(PHOTOS_DIR, f);
    }
  }

  return null;
}

/** Sépare "Prénom Nom" pour compatibilité app (prenom + nom) */
function splitFullName(full) {
  const parts = full.trim().split(/\s+/);
  if (parts.length <= 1) return { prenom: full, nom: '' };
  return { prenom: parts[0], nom: parts.slice(1).join(' ') };
}

// ─── BONUS : embeddings (futur) ──────────────────────────────────────────────

const FACE_API_URL = env.FACE_API_URL || env.VITE_FACE_API_URL || 'http://localhost:8000';

/**
 * Génère un vecteur d'embedding facial (512-dim) depuis un fichier photo local.
 * Nécessite l'API : py -m uvicorn main:app --port 8000 (dossier backend)
 */
async function generateFaceEmbedding(photoPath) {
  if (!photoPath || !existsSync(photoPath)) return [];

  try {
    const buf = readFileSync(photoPath);
    const ext = extname(photoPath).toLowerCase().replace('.', '') || 'jpeg';
    const mime = ext === 'jpg' ? 'jpeg' : ext;
    const base64 = `data:image/${mime};base64,${buf.toString('base64')}`;
    const res = await fetch(`${FACE_API_URL}/api/face/embed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: base64 }),
    });
    if (!res.ok) {
      console.warn(`   ⚠️  Embedding échoué (${res.status}) — lancez l'API sur ${FACE_API_URL}`);
      return [];
    }
    const data = await res.json();
    return Array.isArray(data.embedding) ? data.embedding : [];
  } catch (err) {
    console.warn(`   ⚠️  API visage indisponible (${FACE_API_URL}) :`, err.message);
    return [];
  }
}

// ─── Firestore ───────────────────────────────────────────────────────────────

async function saveStudentToFirestore(db, student, photoURL, dryRun = false) {
  const { prenom, nom: nomFamille } = splitFullName(student.nom);

  if (dryRun) {
    console.log('   [dry-run] Firestore students/' + student.id, {
      nom: nomFamille || student.nom,
      prenom,
      classe: student.classe,
      photoURL: photoURL || '(vide)',
      embedding: '[]',
    });
    return;
  }

  const ref = db.collection('students').doc(student.id);
  const snap = await ref.get();
  const existing = snap.data() || {};

  const hasEmbedding = Array.isArray(existing.embedding) && existing.embedding.length > 0;
  const embedding = hasEmbedding
    ? existing.embedding
    : await generateFaceEmbedding(findPhotoPath(student.id) || '');

  const payload = {
    id: student.id,
    nom: nomFamille || student.nom,
    prenom,
    classe: student.classe,
    groupe: student.classe,
    email: student.email || '',
    photoURL: photoURL || existing.photoURL || '',
    embedding,
    totalAbsences: existing.totalAbsences ?? 0,
    absencesNonJustifiees: existing.absencesNonJustifiees ?? 0,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  if (!snap.exists) {
    payload.createdAt = admin.firestore.FieldValue.serverTimestamp();
  }

  await ref.set(payload, { merge: true });
}

// ─── Pipeline principal ──────────────────────────────────────────────────────

async function importStudents() {
  const dryRun = process.argv.includes('--dry-run');

  console.log('═══════════════════════════════════════════');
  console.log('  Import élèves — Excel + Cloudinary + Firestore');
  if (dryRun) console.log('  MODE DRY-RUN (aucune écriture Firebase/Cloudinary)');
  console.log('═══════════════════════════════════════════\n');

  const db = dryRun ? null : initFirebase();
  const cloudOpts = dryRun ? { useSigned: false, upload_preset: env.CLOUDINARY_UPLOAD_PRESET } : initCloudinary();

  const students = readStudentsFromExcel(EXCEL_PATH);
  console.log(`📄 ${students.length} élève(s) lus depuis ${EXCEL_PATH}\n`);

  if (!students.length) {
    console.error('Aucun élève à importer.');
    process.exit(1);
  }

  let ok = 0;
  let noPhoto = 0;
  let failed = 0;

  for (const student of students) {
    const photoPath = findPhotoPath(student.id);
    let photoURL = '';

    try {
      if (photoPath) {
        if (dryRun) {
          console.log(`📷 [dry-run] Upload ${photoPath} → Cloudinary/students/${student.id}`);
          photoURL = `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME || 'xxx'}/students/${student.id}.jpg`;
        } else {
          console.log(`📷 Upload ${student.id} → Cloudinary…`);
          photoURL = await uploadPhotoToCloudinary(photoPath, student.id, cloudOpts);
        }
      } else {
        console.warn(`⚠️  Photo manquante pour ${student.id} (${student.nom}) — import sans photoURL`);
        noPhoto += 1;
      }

      await saveStudentToFirestore(db, student, photoURL, dryRun);
      console.log(`✅ Firestore ${student.id} — ${student.nom}${photoURL ? '' : ' (sans photo)'}\n`);
      ok += 1;
    } catch (err) {
      console.error(`❌ Erreur ${student.id}:`, err.message || err, '\n');
      failed += 1;
    }
  }

  console.log('═══════════════════════════════════════════');
  console.log(`  Terminé : ${ok} OK | ${noPhoto} sans photo | ${failed} erreurs`);
  console.log('═══════════════════════════════════════════');
  process.exit(failed > 0 ? 1 : 0);
}

importStudents().catch((err) => {
  console.error('\n❌ Échec import :', err.message || err);
  process.exit(1);
});
