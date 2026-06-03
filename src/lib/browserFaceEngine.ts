import * as faceapi from '@vladmandic/face-api';
import { studentDisplayName } from '@/lib/faceMatch';
import type { Student, FaceMatchResult, FaceDetectionOverlay } from '@/types/attendance';

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model';
const MAX_DISTANCE = 0.52;
const AMBIGUITY_GAP = 0.06;

export interface StudentFaceRef {
  studentId: string;
  name: string;
  descriptor: Float32Array;
}

let modelsReady = false;
let modelsLoading: Promise<void> | null = null;
const refsCache = new Map<string, StudentFaceRef[]>();

function cacheKey(students: Student[]): string {
  return students
    .filter((s) => s.photoURL)
    .map((s) => `${s.id}:${s.photoURL}`)
    .join('|');
}

export async function loadBrowserFaceModels(): Promise<void> {
  if (modelsReady) return;
  if (modelsLoading) return modelsLoading;

  modelsLoading = (async () => {
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
    ]);
    modelsReady = true;
  })();

  return modelsLoading;
}

function loadImageCors(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Photo inaccessible: ${url.slice(0, 48)}…`));
    img.src = url;
  });
}

export async function buildReferencesFromStudents(
  students: Student[],
  onProgress?: (done: number, total: number) => void
): Promise<StudentFaceRef[]> {
  const key = cacheKey(students);
  const cached = refsCache.get(key);
  if (cached?.length) return cached;

  await loadBrowserFaceModels();
  const withPhoto = students.filter((s) => s.photoURL);
  const refs: StudentFaceRef[] = [];

  for (let i = 0; i < withPhoto.length; i++) {
    const s = withPhoto[i]!;
    onProgress?.(i, withPhoto.length);
    try {
      const img = await loadImageCors(s.photoURL!);
      const det = await faceapi
        .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.35 }))
        .withFaceLandmarks()
        .withFaceDescriptor();
      if (det?.descriptor) {
        refs.push({
          studentId: s.id,
          name: studentDisplayName(s),
          descriptor: det.descriptor,
        });
      }
    } catch {
      /* ignorer une photo */
    }
    onProgress?.(i + 1, withPhoto.length);
  }

  if (refs.length) refsCache.set(key, refs);
  return refs;
}

function boxToBbox(box: faceapi.Box): [number, number, number, number] {
  return [box.x, box.y, box.x + box.width, box.y + box.height];
}

export async function matchVideoToReferences(
  video: HTMLVideoElement,
  refs: StudentFaceRef[]
): Promise<{ match: FaceMatchResult | null; overlays: FaceDetectionOverlay[] }> {
  if (!modelsReady) {
    return { match: null, overlays: [] };
  }

  const det = await faceapi
    .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.35 }))
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!det) {
    return { match: null, overlays: [] };
  }

  const bbox = boxToBbox(det.detection.box);
  const detScore = det.detection.score;

  if (!refs.length) {
    return {
      match: null,
      overlays: [{ bbox, label: 'Visage détecté', confidence: detScore }],
    };
  }

  let best: StudentFaceRef | null = null;
  let bestDist = Infinity;
  let secondDist = Infinity;

  for (const ref of refs) {
    const d = faceapi.euclideanDistance(det.descriptor, ref.descriptor);
    if (d < bestDist) {
      secondDist = bestDist;
      bestDist = d;
      best = ref;
    } else if (d < secondDist) {
      secondDist = d;
    }
  }

  if (!best || bestDist > MAX_DISTANCE) {
    return {
      match: null,
      overlays: [{ bbox, label: 'Visage non identifié', confidence: detScore }],
    };
  }

  if (secondDist < Infinity && secondDist - bestDist < AMBIGUITY_GAP) {
    return {
      match: null,
      overlays: [{ bbox, label: 'Visage ambigu', confidence: detScore }],
    };
  }

  const confidence = Math.min(0.99, 0.75 + (1 - bestDist / MAX_DISTANCE) * 0.24);
  const match: FaceMatchResult = {
    studentId: best.studentId,
    name: best.name,
    confidence,
    bbox,
  };

  return {
    match,
    overlays: [{ bbox, label: best.name, confidence }],
  };
}
