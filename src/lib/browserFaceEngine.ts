import * as faceapi from '@vladmandic/face-api';
import { studentDisplayName } from '@/lib/faceMatch';
import { computeTextureMotion, sampleFromLandmarks, type LivenessFrameSample } from '@/lib/livenessCheck';
import type { Student, FaceMatchResult, FaceDetectionOverlay } from '@/types/attendance';

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model';
const MAX_DISTANCE = 0.52;
const AMBIGUITY_GAP = 0.06;

export interface StudentFaceRef {
  studentId: string;
  name: string;
  descriptor: Float32Array;
}

export interface LiveVideoFrame {
  bbox: [number, number, number, number];
  detScore: number;
  livenessSample: LivenessFrameSample;
  texturePatch: Uint8Array;
}

export interface LiveScanResult {
  match: FaceMatchResult | null;
  overlays: FaceDetectionOverlay[];
  frame: LiveVideoFrame | null;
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

function matchDescriptor(
  descriptor: Float32Array,
  refs: StudentFaceRef[]
): FaceMatchResult | null {
  let best: StudentFaceRef | null = null;
  let bestDist = Infinity;
  let secondDist = Infinity;

  for (const ref of refs) {
    const d = faceapi.euclideanDistance(descriptor, ref.descriptor);
    if (d < bestDist) {
      secondDist = bestDist;
      bestDist = d;
      best = ref;
    } else if (d < secondDist) {
      secondDist = d;
    }
  }

  if (!best || bestDist > MAX_DISTANCE) return null;
  if (secondDist < Infinity && secondDist - bestDist < AMBIGUITY_GAP) return null;

  const confidence = Math.min(0.99, 0.75 + (1 - bestDist / MAX_DISTANCE) * 0.24);
  return {
    studentId: best.studentId,
    name: best.name,
    confidence,
  };
}

export async function scanLiveVideoFrame(
  video: HTMLVideoElement,
  _refs: StudentFaceRef[],
  prevTexturePatch?: Uint8Array | null
): Promise<LiveScanResult> {
  if (!modelsReady) {
    return { match: null, overlays: [], frame: null };
  }

  const det = await faceapi
    .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.28 }))
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!det?.landmarks || !det.descriptor) {
    return { match: null, overlays: [], frame: null };
  }

  const bbox = boxToBbox(det.detection.box);
  const detScore = det.detection.score;
  const { motion, patch } = computeTextureMotion(video, bbox, prevTexturePatch ?? null);
  const frame: LiveVideoFrame = {
    bbox,
    detScore,
    texturePatch: patch,
    livenessSample: sampleFromLandmarks(det.landmarks, det.descriptor, video, bbox, prevTexturePatch),
  };
  frame.livenessSample.textureMotion = motion;

  return { match: null, frame, overlays: [] };
}

/** Identification uniquement après validation vivacité */
export function identifyLiveDescriptor(
  descriptor: Float32Array,
  refs: StudentFaceRef[],
  bbox: [number, number, number, number]
): LiveScanResult {
  if (!refs.length) {
    return { match: null, frame: null, overlays: [] };
  }

  const matched = matchDescriptor(descriptor, refs);
  if (!matched) {
    return {
      match: null,
      frame: null,
      overlays: [{ bbox, label: 'Visage non identifié', variant: 'warn' }],
    };
  }

  return {
    match: { ...matched, bbox },
    frame: null,
    overlays: [{ bbox, label: matched.name, confidence: matched.confidence, variant: 'ok' }],
  };
}

/** @deprecated Utiliser scanLiveVideoFrame */
export async function matchVideoToReferences(
  video: HTMLVideoElement,
  refs: StudentFaceRef[]
): Promise<{ match: FaceMatchResult | null; overlays: FaceDetectionOverlay[] }> {
  const r = await scanLiveVideoFrame(video, refs);
  return { match: r.match, overlays: r.overlays };
}
