import { matchEmbeddingToStudents, normalizeEmbedding, studentDisplayName } from '@/lib/faceMatch';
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

function splitName(full: string): { prenom: string; nom: string } {
  const parts = full.trim().split(/\s+/);
  if (parts.length < 2) return { prenom: full, nom: '' };
  return { prenom: parts[0]!, nom: parts.slice(1).join(' ') };
}

const STAG_PROFILES = [
  { id: 'stag-001', name: 'Youssef El Amrani', email: 'youssef.elamrani@cmc.ma', seed: 'youssef' },
  { id: 'stag-002', name: 'Sara Idrissi', email: 'sara.idrissi@cmc.ma', seed: 'sara' },
  { id: 'stag-003', name: 'Omar Benjelloun', email: 'omar.benjelloun@cmc.ma', seed: 'omar' },
  { id: 'stag-004', name: 'Nadia Alaoui', email: 'nadia.alaoui@cmc.ma', seed: 'nadia' },
];

export const DEFAULT_GROUPE_DEMO = 'Digital-groupe1';

export function demoEmbeddingForStudent(studentId: string): number[] {
  return seededEmbedding(studentId);
}

export function getDemoStudents(): Student[] {
  return STAG_PROFILES.map((p, i) => {
    const { prenom, nom } = splitName(p.name);
    return {
      id: p.id,
      prenom,
      nom,
      groupe: DEFAULT_GROUPE_DEMO,
      email: p.email,
      embedding: i < 2 ? seededEmbedding(p.seed) : undefined,
      totalAbsences: 0,
      absencesNonJustifiees: 0,
      createdAt: new Date(),
    };
  });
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
