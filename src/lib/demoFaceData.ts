import { matchEmbeddingToStudents, normalizeEmbedding } from '@/lib/faceMatch';
import { DEMO_GROUP_STAGIAIRES } from '@/lib/demoStagiaires';
import { getClassStagiaireEmail } from '@/lib/formateurClasses';
import { attachStudentPhotos, listStudentIdsWithPhotos } from '@/lib/studentPhotos';
import type { Student, FaceMatchResult, FaceDetectionOverlay } from '@/types/attendance';

export function seededEmbedding(seed: string): number[] {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const v: number[] = [];
  for (let i = 0; i < 512; i++) {
    h = (h * 1664525 + 1013904223 + i) >>> 0;
    v.push((h / 0xffffffff) * 2 - 1);
  }
  return normalizeEmbedding(v);
}

/** Stagiaires présents dans data/eleves.xlsx mais hors groupe démo DEV101 */
const EXTRA_SCAN_STUDENTS: { id: string; name: string; email: string }[] = [
  { id: 'stag-007', name: 'Karim Moussaoui', email: 'karim.moussaoui@gmail.com' },
  { id: 'stag-008', name: 'Salma Benhaddou', email: 'salma.benhaddou@gmail.com' },
  { id: 'stag-009', name: 'Hamza Tazi', email: 'hamza.tazi@gmail.com' },
  { id: 'stag-011', name: 'Yassine Cherkaoui', email: 'yassine.cherkaoui@gmail.com' },
  { id: 'stag-013', name: 'Anas Alaoui', email: 'anas.alaoui@gmail.com' },
];

export const DEFAULT_GROUPE_DEMO = 'Digital-groupe1';

function splitName(full: string): { prenom: string; nom: string } {
  const parts = full.trim().split(/\s+/);
  if (parts.length < 2) return { prenom: full, nom: '' };
  return { prenom: parts[0]!, nom: parts.slice(1).join(' ') };
}

function toStudent(
  id: string,
  name: string,
  email: string,
  prenom?: string,
  nom?: string
): Student {
  const split = prenom && nom ? { prenom, nom } : splitName(name);
  return {
    id,
    prenom: split.prenom,
    nom: split.nom,
    groupe: DEFAULT_GROUPE_DEMO,
    email,
    totalAbsences: 0,
    absencesNonJustifiees: 0,
    createdAt: new Date(),
  };
}

export function demoEmbeddingForStudent(studentId: string): number[] {
  return seededEmbedding(studentId);
}

export function getDemoStudents(): Student[] {
  const photoIds = new Set(listStudentIdsWithPhotos());
  const core = DEMO_GROUP_STAGIAIRES.map((s) =>
    toStudent(
      s.id,
      s.name,
      getClassStagiaireEmail(s.id),
      s.prenom,
      s.nom
    )
  );

  const coreIds = new Set(core.map((s) => s.id));
  const extras = EXTRA_SCAN_STUDENTS.filter(
    (s) => photoIds.has(s.id) && !coreIds.has(s.id)
  ).map((s) => toStudent(s.id, s.name, s.email));

  return attachStudentPhotos([...core, ...extras]);
}

/** Match par visage (embedding de la frame), pas par ordre de liste */
export function offlineAnalyzeFrame(
  imageBase64: string,
  students: Student[],
  threshold = 0.62
): { match: FaceMatchResult | null; overlays: FaceDetectionOverlay[] } {
  const frameEmb = seededEmbedding(imageBase64.slice(-400));
  const enrolled = students.filter((s) => s.embedding?.length);
  const m = matchEmbeddingToStudents(frameEmb, enrolled, threshold);
  const bbox: [number, number, number, number] = [90, 70, 270, 310];
  if (!m) return { match: null, overlays: [] };
  return {
    match: { ...m, bbox },
    overlays: [{ bbox, label: m.name, confidence: m.confidence }],
  };
}

export function getDemoRecognizeResult(
  imageBase64: string,
  students?: Student[],
  threshold = 0.5
): {
  match: FaceMatchResult | null;
  embedOnly: { embedding: number[]; bbox: [number, number, number, number] };
} {
  const { match } = offlineAnalyzeFrame(
    imageBase64,
    students ?? getDemoStudents(),
    Math.max(threshold, 0.62)
  );
  const emb = seededEmbedding(imageBase64.slice(-80));
  return { match, embedOnly: { embedding: emb, bbox: [90, 70, 270, 310] } };
}

export function resetDemoFaceScan() {
  /* plus de file d'attente séquentielle */
}
