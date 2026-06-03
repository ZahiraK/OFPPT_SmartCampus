/**
 * Reconnaissance faciale — appel API Python InsightFace (mock en démo).
 * TODO: POST http://localhost:8000/recognize avec image base64
 */

export interface FaceRecognitionResult {
  stagiaireId: string;
  displayName: string;
  confidence: number;
}

const DEMO_QUEUE: FaceRecognitionResult[] = [
  { stagiaireId: 'stag-001', displayName: 'Youssef El Amrani', confidence: 0.97 },
  { stagiaireId: 'stag-002', displayName: 'Sara Idrissi', confidence: 0.94 },
  { stagiaireId: 'stag-003', displayName: 'Omar Benjelloun', confidence: 0.91 },
  { stagiaireId: 'stag-004', displayName: 'Nadia Alaoui', confidence: 0.89 },
];

let queueIndex = 0;

export async function recognizeFaceFromCamera(): Promise<FaceRecognitionResult | null> {
  await new Promise((r) => setTimeout(r, 2200));
  const result = DEMO_QUEUE[queueIndex % DEMO_QUEUE.length];
  queueIndex += 1;
  return result;
}
