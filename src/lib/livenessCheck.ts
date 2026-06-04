import type { FaceLandmarks68 } from '@vladmandic/face-api';

const LANDMARK_IDS = [30, 36, 45, 8, 51, 57] as const;

export type ChallengeStep = 'passive' | 'verified';

export interface LivenessFrameSample {
  ear: number;
  noseX: number;
  noseY: number;
  faceScale: number;
  descriptor: Float32Array;
  absPoints: { x: number; y: number }[];
  shapeRatios: number[];
  headYaw: number;
  textureMotion: number;
}

const MAX_SAMPLES = 24;
/** Frames avant identification (~0,5 s à 120 ms / frame) */
const MIN_FRAMES_IDENTIFY = 3;
/** Frames avant décision anti-photo forte */
const MIN_FRAMES_SPOOF = 7;

const MIN_TEXTURE_LIVE = 1.25;
const MIN_TEXTURE_VAR = 0.35;
const SHAPE_FLAT = 0.0032;
const RIGID_PHOTO = 0.62;

function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function eyeAspectRatio(eye: { x: number; y: number }[]): number {
  const v1 = dist(eye[1]!, eye[5]!);
  const v2 = dist(eye[2]!, eye[4]!);
  const h = dist(eye[0]!, eye[3]!);
  return h < 1e-6 ? 0.3 : (v1 + v2) / (2 * h);
}

function std(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(values.reduce((a, x) => a + (x - mean) ** 2, 0) / values.length);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Patch joue — micro-mouvement (faible sur photo figée) */
export function computeTextureMotion(
  video: HTMLVideoElement,
  bbox: [number, number, number, number],
  prevPatch: Uint8Array | null
): { motion: number; patch: Uint8Array } {
  const [x1, y1, x2, y2] = bbox;
  const fw = video.videoWidth;
  const fh = video.videoHeight;
  const bw = x2 - x1;
  const bh = y2 - y1;
  const size = 24;
  const px = clamp(Math.floor(x1 + bw * 0.62), 0, fw - size);
  const py = clamp(Math.floor(y1 + bh * 0.45), 0, fh - size);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const empty = new Uint8Array(size * size);
  if (!ctx) return { motion: 0, patch: empty };

  try {
    ctx.drawImage(video, px, py, size, size, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);
    const patch = new Uint8Array(size * size);
    for (let i = 0; i < patch.length; i++) {
      const o = i * 4;
      patch[i] = (0.299 * data[o]! + 0.587 * data[o + 1]! + 0.114 * data[o + 2]!) | 0;
    }

    if (!prevPatch || prevPatch.length !== patch.length) {
      return { motion: 0, patch };
    }

    let mad = 0;
    for (let i = 0; i < patch.length; i++) {
      mad += Math.abs(patch[i]! - prevPatch[i]!);
    }
    return { motion: mad / patch.length, patch };
  } catch {
    return { motion: 0, patch: empty };
  }
}

export function analyzePhoneFrameLikelihood(): number {
  return 0;
}

export function analyzeScreenLikelihood(): number {
  return 0;
}

function buildShapeRatios(
  positions: { x: number; y: number }[],
  faceScale: number
): number[] {
  const nose = positions[30]!;
  const le = positions[36]!;
  const re = positions[45]!;
  const chin = positions[8]!;
  const ml = positions[48]!;
  const mr = positions[54]!;
  const s = faceScale || 1;
  return [
    dist(le, re) / s,
    dist(nose, chin) / s,
    dist(ml, mr) / s,
    dist(le, nose) / s,
    dist(re, nose) / s,
  ];
}

export function sampleFromLandmarks(
  landmarks: FaceLandmarks68,
  descriptor: Float32Array,
  textureMotion = 0
): LivenessFrameSample {
  const positions = landmarks.positions;
  const leftEar = eyeAspectRatio(landmarks.getLeftEye());
  const rightEar = eyeAspectRatio(landmarks.getRightEye());
  const ear = (leftEar + rightEar) / 2;
  const nose = positions[30]!;
  const leftEye = positions[36]!;
  const rightEye = positions[45]!;
  const chin = positions[8]!;
  const faceScale = Math.max(dist(leftEye, rightEye), dist(nose, chin), 40);

  const absPoints = LANDMARK_IDS.map((id) => {
    const p = positions[id]!;
    return { x: p.x / faceScale, y: p.y / faceScale };
  });

  const midEyeX = (leftEye.x + rightEye.x) / 2;
  const headYaw = (nose.x - midEyeX) / faceScale;

  return {
    ear,
    noseX: nose.x / faceScale,
    noseY: nose.y / faceScale,
    faceScale: faceScale * faceScale,
    descriptor,
    absPoints,
    shapeRatios: buildShapeRatios(positions, faceScale),
    headYaw,
    textureMotion,
  };
}

export interface LivenessStatus {
  isLive: boolean;
  isSpoof: boolean;
  blockIdentity: boolean;
  hint: string;
  progress: number;
  step: ChallengeStep;
}

function detectBlink(samples: LivenessFrameSample[]): boolean {
  if (samples.length < 4) return false;
  const ears = samples.map((s) => s.ear);
  const max = Math.max(...ears);
  const min = Math.min(...ears);
  return max - min >= 0.028 || (max > 0.1 && min < max * 0.76);
}

function rigidMotionRatio(samples: LivenessFrameSample[]): number {
  if (samples.length < 3) return 0;
  let rigidFrames = 0;
  let checked = 0;

  for (let i = 1; i < samples.length; i++) {
    const prev = samples[i - 1]!.absPoints;
    const curr = samples[i]!.absPoints;
    const deltas = curr.map((p, j) => ({
      dx: p.x - prev[j]!.x,
      dy: p.y - prev[j]!.y,
    }));
    const ref = deltas[0]!;
    const refMag = Math.hypot(ref.dx, ref.dy);
    if (refMag < 0.0008) continue;
    checked++;
    let aligned = 0;
    for (const d of deltas) {
      const mag = Math.hypot(d.dx, d.dy);
      if (mag < 0.0008) continue;
      const cos = (ref.dx * d.dx + ref.dy * d.dy) / (refMag * mag);
      if (cos > 0.92) aligned++;
    }
    if (aligned >= Math.ceil(deltas.length * 0.82)) rigidFrames++;
  }
  return checked < 2 ? 0 : rigidFrames / checked;
}

function shapeVariance(samples: LivenessFrameSample[]): number {
  if (samples.length < 3) return 0;
  const dims = samples[0]!.shapeRatios.length;
  let total = 0;
  for (let d = 0; d < dims; d++) {
    total += std(samples.map((s) => s.shapeRatios[d]!));
  }
  return total / dims;
}

function textureVariance(samples: LivenessFrameSample[]): number {
  return std(samples.map((s) => s.textureMotion));
}

/** Photo / écran : image plate + mouvement rigide, sans vivacité peau */
function detectPhotoAttack(samples: LivenessFrameSample[]): boolean {
  if (samples.length < MIN_FRAMES_SPOOF) return false;

  const recent = samples.slice(-MIN_FRAMES_SPOOF);
  const shapeVar = shapeVariance(recent);
  const rigid = rigidMotionRatio(recent);
  const maxTex = Math.max(...recent.map((s) => s.textureMotion));
  const avgTex = recent.reduce((a, s) => a + s.textureMotion, 0) / recent.length;
  const texVar = textureVariance(recent);

  const staticFlat =
    maxTex < MIN_TEXTURE_LIVE * 0.75 &&
    avgTex < MIN_TEXTURE_LIVE * 0.65 &&
    texVar < MIN_TEXTURE_VAR &&
    shapeVar < SHAPE_FLAT;

  const rigidFlat = rigid >= RIGID_PHOTO && shapeVar < SHAPE_FLAT && maxTex < MIN_TEXTURE_LIVE;

  return staticFlat || rigidFlat;
}

/** Vivacité passive : pas besoin de rapprocher ni cligner volontairement */
function passiveLive(samples: LivenessFrameSample[]): boolean {
  if (samples.length < MIN_FRAMES_IDENTIFY) return false;

  const recent = samples.slice(-Math.min(10, samples.length));
  const maxTex = Math.max(...recent.map((s) => s.textureMotion));
  const texVar = textureVariance(recent);
  const shapeVar = shapeVariance(recent);
  const yawVar = std(recent.map((s) => s.headYaw));

  if (detectBlink(recent)) return true;
  if (maxTex >= MIN_TEXTURE_LIVE) return true;
  if (texVar >= MIN_TEXTURE_VAR && maxTex >= 0.9) return true;
  if (shapeVar >= SHAPE_FLAT * 1.1) return true;
  if (yawVar >= 0.007) return true;

  return false;
}

/**
 * Vivacité passive : identification rapide, blocage seulement si photo/écran probable.
 */
export class LivenessTracker {
  private samples: LivenessFrameSample[] = [];
  private texturePatch: Uint8Array | null = null;

  reset(): void {
    this.samples = [];
    this.texturePatch = null;
  }

  getTexturePatch(): Uint8Array | null {
    return this.texturePatch;
  }

  setTexturePatch(patch: Uint8Array): void {
    this.texturePatch = patch;
  }

  add(sample: LivenessFrameSample): void {
    this.samples.push(sample);
    if (this.samples.length > MAX_SAMPLES) {
      this.samples.shift();
    }
  }

  evaluate(): LivenessStatus {
    const n = this.samples.length;

    if (n < 2) {
      return {
        isLive: false,
        isSpoof: false,
        blockIdentity: true,
        hint: 'Visage détecté…',
        progress: 20,
        step: 'passive',
      };
    }

    if (detectPhotoAttack(this.samples)) {
      return {
        isLive: false,
        isSpoof: true,
        blockIdentity: true,
        hint: 'Photo ou écran détecté — utilisez votre visage en direct',
        progress: 0,
        step: 'passive',
      };
    }

    const live = passiveLive(this.samples);
    const ready = live || n >= 10;

    if (ready) {
      return {
        isLive: true,
        isSpoof: false,
        blockIdentity: false,
        hint: 'Identification…',
        progress: 100,
        step: 'verified',
      };
    }

    return {
      isLive: false,
      isSpoof: false,
      blockIdentity: true,
      hint: 'Restez face à la caméra (pas de photo)',
      progress: Math.min(85, 25 + n * 12),
      step: 'passive',
    };
  }
}
