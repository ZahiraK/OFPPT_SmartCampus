/**
 * Reconnaissance faciale — appel API Python InsightFace (mock en démo).
 * TODO: POST http://localhost:8000/recognize avec image base64
 */

export interface FaceRecognitionResult {
  stagiaireId: string;
  displayName: string;
  confidence: number;
}

import { DEMO_GROUP_STAGIAIRES } from '@/lib/demoStagiaires';

const DEMO_QUEUE: FaceRecognitionResult[] = DEMO_GROUP_STAGIAIRES.map((s, i) => ({
  stagiaireId: s.id,
  displayName: s.name,
  confidence: 0.97 - i * 0.02,
}));

let queueIndex = 0;

export async function recognizeFaceFromCamera(): Promise<FaceRecognitionResult | null> {
  await new Promise((r) => setTimeout(r, 2200));
  const result = DEMO_QUEUE[queueIndex % DEMO_QUEUE.length];
  queueIndex += 1;
  return result;
}
