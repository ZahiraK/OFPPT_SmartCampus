import type { FaceLandmarks68 } from '@vladmandic/face-api';

const LANDMARK_IDS = [30, 36, 45, 8, 51, 57] as const;

export type ChallengeStep = 'baseline' | 'approach' | 'blink' | 'verified';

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

const MAX_SAMPLES = 40;
const MIN_BASELINE = 4;
const APPROACH_SCALE_FACTOR = 1.16;
const MIN_TEXTURE_LIVE = 2.2;
const SHAPE_FLAT = 0.0048;
const RIGID_PHOTO = 0.5;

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

function median(values: number[]): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Patch joue — micro-mouvement de peau (0 sur photo d'écran, >2 sur visage réel) */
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
  const size = 28;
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

export function analyzePhoneFrameLikelihood(
  _video: HTMLVideoElement,
  _bbox: [number, number, number, number]
): number {
  return 0;
}

export function analyzeScreenLikelihood(
  _video: HTMLVideoElement,
  _bbox: [number, number, number, number]
): number {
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
  video?: HTMLVideoElement | null,
  bbox?: [number, number, number, number],
  prevTexturePatch?: Uint8Array | null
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

  let textureMotion = 0;
  if (video && bbox) {
    const t = computeTextureMotion(video, bbox, prevTexturePatch ?? null);
    textureMotion = t.motion;
  }

  const pixelScale = bbox ? (bbox[2] - bbox[0]) * (bbox[3] - bbox[1]) : faceScale;

  return {
    ear,
    noseX: nose.x / faceScale,
    noseY: nose.y / faceScale,
    faceScale: pixelScale,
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
  return max - min >= 0.03 || (max > 0.1 && min < max * 0.74);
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
    if (refMag < 0.001) continue;
    checked++;
    let aligned = 0;
    for (const d of deltas) {
      const mag = Math.hypot(d.dx, d.dy);
      if (mag < 0.001) continue;
      const cos = (ref.dx * d.dx + ref.dy * d.dy) / (refMag * mag);
      if (cos > 0.9) aligned++;
    }
    if (aligned >= Math.ceil(deltas.length * 0.8)) rigidFrames++;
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

/** Photo/écran : zoom sans texture peau, ou image plate rigide */
function detectPhotoAttack(samples: LivenessFrameSample[]): boolean {
  if (samples.length < 6) return false;

  const scales = samples.map((s) => s.faceScale);
  const minS = Math.min(...scales);
  const maxS = Math.max(...scales);
  const scaleRange = minS > 0 ? (maxS - minS) / minS : 0;

  const shapeVar = shapeVariance(samples);
  const rigid = rigidMotionRatio(samples);
  const avgTexture = samples.reduce((a, s) => a + s.textureMotion, 0) / samples.length;
  const maxTexture = Math.max(...samples.map((s) => s.textureMotion));

  const zoomWithoutSkin = scaleRange > 0.08 && maxTexture < MIN_TEXTURE_LIVE && shapeVar < SHAPE_FLAT;
  const flatRigid =
    rigid >= RIGID_PHOTO && shapeVar < SHAPE_FLAT && avgTexture < MIN_TEXTURE_LIVE * 0.9;

  return zoomWithoutSkin || flatRigid;
}

export class LivenessTracker {
  private samples: LivenessFrameSample[] = [];
  private step: ChallengeStep = 'baseline';
  private baseScale = 0;
  private approachDone = false;
  private blinkDone = false;
  private texturePatch: Uint8Array | null = null;

  reset(): void {
    this.samples = [];
    this.step = 'baseline';
    this.baseScale = 0;
    this.approachDone = false;
    this.blinkDone = false;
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

    if (n < MIN_BASELINE) {
      return {
        isLive: false,
        isSpoof: false,
        blockIdentity: true,
        hint: 'Visage détecté — restez face à la caméra',
        progress: 15,
        step: 'baseline',
      };
    }

    if (detectPhotoAttack(this.samples)) {
      this.reset();
      return {
        isLive: false,
        isSpoof: true,
        blockIdentity: true,
        hint: 'Photo / écran détecté — pas de téléphone, visage réel seulement',
        progress: 0,
        step: 'baseline',
      };
    }

    const scales = this.samples.map((s) => s.faceScale);
    const currentScale = scales[scales.length - 1]!;

    if (this.step === 'baseline') {
      this.baseScale = median(scales);
      if (n >= MIN_BASELINE) {
        this.step = 'approach';
      }
      return {
        isLive: false,
        isSpoof: false,
        blockIdentity: true,
        hint: '① Rapprochez votre visage de la caméra (pas une photo)',
        progress: 25,
        step: 'approach',
      };
    }

    if (this.step === 'approach') {
      if (this.baseScale > 0 && currentScale >= this.baseScale * APPROACH_SCALE_FACTOR) {
        const recent = this.samples.slice(-6);
        const texOk = Math.max(...recent.map((s) => s.textureMotion)) >= MIN_TEXTURE_LIVE;
        const shapeOk = shapeVariance(recent) >= SHAPE_FLAT;
        if (texOk || shapeOk) {
          this.approachDone = true;
          this.step = 'blink';
        }
      }
      if (!this.approachDone) {
        const pct = this.baseScale > 0 ? Math.min(90, (currentScale / (this.baseScale * APPROACH_SCALE_FACTOR)) * 70) : 30;
        return {
          isLive: false,
          isSpoof: false,
          blockIdentity: true,
          hint: '① Rapprochez encore un peu (visage réel, pas photo téléphone)',
          progress: Math.round(pct),
          step: 'approach',
        };
      }
    }

    if (this.step === 'blink') {
      if (detectBlink(this.samples)) {
        this.blinkDone = true;
        this.step = 'verified';
      } else {
        return {
          isLive: false,
          isSpoof: false,
          blockIdentity: true,
          hint: '② Clignez des yeux lentement',
          progress: 80,
          step: 'blink',
        };
      }
    }

    if (this.step === 'verified' && this.approachDone && this.blinkDone) {
      const avgTex = this.samples.slice(-8).reduce((a, s) => a + s.textureMotion, 0) / Math.min(8, n);
      if (avgTex >= MIN_TEXTURE_LIVE * 0.85 || shapeVariance(this.samples) >= SHAPE_FLAT) {
        return {
          isLive: true,
          isSpoof: false,
          blockIdentity: false,
          hint: 'Visage réel confirmé',
          progress: 100,
          step: 'verified',
        };
      }
    }

    return {
      isLive: false,
      isSpoof: false,
      blockIdentity: true,
      hint: '② Clignez des yeux',
      progress: 85,
      step: 'blink',
    };
  }
}
