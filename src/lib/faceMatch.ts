import type { Student, FaceMatchResult } from '@/types/attendance';

export const MATCH_THRESHOLD = 0.5;
/** En dessous : pas de nom affiché ni de présence automatique */
export const AUTO_MARK_THRESHOLD = 0.62;
export const HIGH_CONFIDENCE = 0.7;

export function studentDisplayName(s: Student): string {
  return `${s.prenom} ${s.nom}`.trim();
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  const d = Math.sqrt(na) * Math.sqrt(nb);
  return d < 1e-8 ? -1 : dot / d;
}

export function normalizeEmbedding(v: number[]): number[] {
  let n = 0;
  for (const x of v) n += x * x;
  n = Math.sqrt(n);
  return n < 1e-8 ? v : v.map((x) => x / n);
}

export function matchEmbeddingToStudents(
  query: number[],
  students: Student[],
  threshold = MATCH_THRESHOLD
): FaceMatchResult | null {
  const q = normalizeEmbedding(query);
  let best: FaceMatchResult | null = null;
  let bestScore = threshold;

  for (const s of students) {
    if (!s.embedding?.length) continue;
    const score = cosineSimilarity(q, normalizeEmbedding(s.embedding));
    if (score > bestScore) {
      bestScore = score;
      best = {
        studentId: s.id,
        name: studentDisplayName(s),
        confidence: score,
      };
    }
  }
  return best;
}

export function centerFaceBbox(
  videoWidth: number,
  videoHeight: number
): [number, number, number, number] {
  const w = videoWidth * 0.42;
  const h = videoHeight * 0.52;
  const x1 = (videoWidth - w) / 2;
  const y1 = (videoHeight - h) / 2;
  return [x1, y1, x1 + w, y1 + h];
}
