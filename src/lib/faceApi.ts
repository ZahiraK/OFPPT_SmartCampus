import { isDemoMode } from '@/lib/firebase';
import { AUTO_MARK_THRESHOLD, matchEmbeddingToStudents, normalizeEmbedding } from '@/lib/faceMatch';
import type { Student, FaceMatchResult } from '@/types/attendance';
import { getDemoRecognizeResult } from '@/lib/demoFaceData';

const API_BASE = import.meta.env.VITE_FACE_API_URL ?? 'http://localhost:8000';

export interface RecognizeFace {
  bbox: [number, number, number, number];
  embedding: number[];
  detScore?: number;
}

export function captureFrameFromVideo(video: HTMLVideoElement, quality = 0.85): string | null {
  if (!video.videoWidth) return null;
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0);
  return canvas.toDataURL('image/jpeg', quality);
}

function wrapFetchError(err: unknown): Error {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg === 'Failed to fetch' || msg.includes('NetworkError')) {
    return new Error(
      `API visage inaccessible (${API_BASE}). Dans un 2e terminal : npm run dev:api`
    );
  }
  return err instanceof Error ? err : new Error(msg);
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const detail = (err as { detail?: { message?: string } }).detail;
      throw new Error(typeof detail === 'object' ? detail?.message : res.statusText);
    }
    return res.json() as Promise<T>;
  } catch (e) {
    throw wrapFetchError(e);
  }
}

export async function extractEmbedding(imageBase64: string): Promise<{
  embedding: number[];
  bbox: [number, number, number, number];
}> {
  if (isDemoMode) {
    return getDemoRecognizeResult(imageBase64).embedOnly;
  }
  const data = await postJson<{ embedding: number[]; bbox: number[] }>('/api/face/embed', {
    image: imageBase64,
  });
  return {
    embedding: normalizeEmbedding(data.embedding),
    bbox: data.bbox as [number, number, number, number],
  };
}

export interface LiveFrameAnalysis {
  match: FaceMatchResult | null;
  /** Chaque visage reconnu avec confiance suffisante */
  matches: FaceMatchResult[];
  overlays: import('@/types/attendance').FaceDetectionOverlay[];
}

/** Embedding 512-dim depuis photo Cloudinary / Firestore (photoURL) */
export async function extractEmbeddingFromPhotoUrl(photoURL: string): Promise<number[]> {
  const res = await fetch(photoURL);
  if (!res.ok) throw new Error(`Photo inaccessible (${res.status})`);
  const blob = await res.blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Lecture photo impossible'));
    reader.readAsDataURL(blob);
  });
  const { embedding } = await extractEmbedding(dataUrl);
  return embedding;
}

/** Détection live : bbox + nom du compte reconnu (embeddings BDD) */
export async function analyzeLiveFrame(
  imageBase64: string,
  students: Student[],
  threshold = 0.5,
  /** Libellé pendant l’inscription (visage → compte choisi) */
  previewLabel?: string
): Promise<LiveFrameAnalysis> {
  if (isDemoMode) {
    const demo = getDemoRecognizeResult(imageBase64, students, threshold);
    const match = demo.match;
    const overlays = match
      ? [{ bbox: match.bbox!, label: match.name, confidence: match.confidence }]
      : previewLabel
        ? [{ bbox: [90, 70, 270, 310] as [number, number, number, number], label: previewLabel, confidence: 0.9 }]
        : [];
    return { match, matches: match ? [match] : [], overlays };
  }

  const data = await postJson<{ faces: RecognizeFace[] }>('/api/face/recognize', {
    image: imageBase64,
  });
  const faces = data.faces ?? [];
  if (!faces.length) return { match: null, matches: [], overlays: [] };

  const enrolled = students.filter((s) => s.embedding?.length);
  const matches: FaceMatchResult[] = [];
  let best: FaceMatchResult | null = null;

  const overlays = faces.map((face) => {
    const m = enrolled.length
      ? matchEmbeddingToStudents(
          normalizeEmbedding(face.embedding),
          enrolled,
          AUTO_MARK_THRESHOLD
        )
      : null;
    if (m) {
      const full = { ...m, bbox: face.bbox };
      matches.push(full);
      if (!best || m.confidence > best.confidence) best = full;
    }
    return {
      bbox: face.bbox,
      label: m?.name ?? previewLabel,
      confidence: m?.confidence ?? face.detScore,
    };
  });

  return { match: best, matches, overlays };
}

export async function recognizeLiveFrame(
  imageBase64: string,
  students: Student[],
  threshold = 0.5
): Promise<FaceMatchResult | null> {
  const { match } = await analyzeLiveFrame(imageBase64, students, threshold);
  return match;
}

export async function checkFaceApiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}
