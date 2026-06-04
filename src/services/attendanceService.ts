import {
  collection,
  doc,
  updateDoc,
  query,
  where,
  getDocs,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { db, isDemoMode } from '@/lib/firebase';
import { uploadFacePhoto } from '@/lib/cloudinary';
import { extractEmbeddingFromPhotoUrl } from '@/lib/faceApi';
import { getDemoStudents, DEFAULT_GROUPE_DEMO, seededEmbedding } from '@/lib/demoFaceData';
import { attachStudentPhotos } from '@/lib/studentPhotos';
import type { Student } from '@/types/attendance';

export const ATTENDANCE_COLLECTIONS = {
  students: 'students',
  attendance: 'attendance',
} as const;

export const DEFAULT_GROUPE = DEFAULT_GROUPE_DEMO;

const DEMO_KEY = 'cmc-students-demo';

function loadDemo(): Student[] {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) {
      const cached = JSON.parse(raw) as Student[];
      const template = new Map(getDemoStudents().map((s) => [s.id, s]));
      const merged = cached.map((s) => {
        const t = template.get(s.id);
        if (!t) return s;
        return {
          ...s,
          prenom: t.prenom,
          nom: t.nom,
          email: t.email,
          photoURL: t.photoURL ?? s.photoURL,
        };
      });
      return attachStudentPhotos(merged);
    }
  } catch {
    /* ignore */
  }
  return getDemoStudents();
}

function saveDemo(students: Student[]) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(students));
}

/** Embeddings depuis photoURL (navigateur) — permet le scan si l’API Python est absente */
export async function buildClientEmbeddingsFromPhotos(students: Student[]): Promise<Student[]> {
  const out: Student[] = [];
  for (const s of students) {
    if (!s.photoURL) {
      out.push(s);
      continue;
    }
    try {
      const res = await fetch(s.photoURL);
      const blob = await res.blob();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result as string);
        r.onerror = () => reject(new Error('read'));
        r.readAsDataURL(blob);
      });
      out.push({ ...s, embedding: seededEmbedding(dataUrl) });
    } catch {
      out.push(s);
    }
  }
  return out;
}

export async function fetchStudentsByGroupe(groupe: string): Promise<Student[]> {
  if (isDemoMode) {
    const list = loadDemo().filter((s) => s.groupe === groupe || groupe === 'all');
    return attachStudentPhotos(list);
  }
  const byGroupe = query(
    collection(db, ATTENDANCE_COLLECTIONS.students),
    where('groupe', '==', groupe)
  );
  const byClasse = query(
    collection(db, ATTENDANCE_COLLECTIONS.students),
    where('classe', '==', groupe)
  );
  const [snapG, snapC] = await Promise.all([getDocs(byGroupe), getDocs(byClasse)]);
  const map = new Map<string, Student>();
  for (const d of [...snapG.docs, ...snapC.docs]) {
    map.set(d.id, { id: d.id, ...d.data() } as Student);
  }
  return [...map.values()];
}

/** Crée les embeddings manquants à partir des photoURL déjà en Firestore / Cloudinary */
export async function hydrateEmbeddingsFromPhotos(students: Student[]): Promise<Student[]> {
  const out: Student[] = [];

  for (const s of students) {
    if (s.embedding?.length) {
      out.push(s);
      continue;
    }
    if (!s.photoURL && !isDemoMode) {
      out.push(s);
      continue;
    }

    try {
      const embedding = await extractEmbeddingFromPhotoUrl(s.photoURL!);
      const updated = { ...s, embedding };

      if (isDemoMode) {
        const list = loadDemo();
        const i = list.findIndex((x) => x.id === s.id);
        if (i >= 0) {
          list[i] = updated;
          saveDemo(list);
        }
      } else {
        await updateDoc(doc(db, ATTENDANCE_COLLECTIONS.students, s.id), { embedding });
      }

      out.push(updated);
    } catch {
      out.push(s);
    }
  }

  return out;
}

/** Met à jour l’embedding sans changer la photoURL (photo déjà en BDD) */
export async function saveStudentEmbedding(studentId: string, embedding: number[]): Promise<void> {
  if (isDemoMode) {
    const list = loadDemo();
    const i = list.findIndex((s) => s.id === studentId);
    if (i >= 0) {
      list[i] = { ...list[i]!, embedding };
      saveDemo(list);
    }
    return;
  }
  await updateDoc(doc(db, ATTENDANCE_COLLECTIONS.students, studentId), { embedding });
}

export async function saveStudentFaceProfile(
  studentId: string,
  embedding: number[],
  photoDataUrl: string
): Promise<string> {
  const photoURL = await uploadFacePhoto(photoDataUrl, `student_${studentId}`);

  if (isDemoMode) {
    const list = loadDemo();
    const i = list.findIndex((s) => s.id === studentId);
    if (i >= 0) {
      list[i] = { ...list[i]!, embedding, photoURL };
      saveDemo(list);
    }
    return photoURL;
  }

  await updateDoc(doc(db, ATTENDANCE_COLLECTIONS.students, studentId), {
    embedding,
    photoURL,
  });
  return photoURL;
}

export async function ensureDemoStudentDocs(): Promise<void> {
  if (!isDemoMode) return;
  saveDemo(getDemoStudents());
}

export async function saveSessionAttendance(
  sessionId: string,
  studentId: string,
  status: 'present' | 'absent',
  confidence?: number,
  detectedBy: 'camera' | 'manuel' = 'camera'
): Promise<void> {
  const payload = {
    sessionId,
    studentId,
    status,
    detectedBy,
    confidence: confidence ?? null,
    timestamp: Timestamp.now(),
  };

  if (isDemoMode) return;

  await setDoc(doc(db, ATTENDANCE_COLLECTIONS.attendance, `${sessionId}_${studentId}`), payload);
}
