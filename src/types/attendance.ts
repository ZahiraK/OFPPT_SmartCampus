export interface Student {
  id: string;
  nom: string;
  prenom: string;
  groupe: string;
  email: string;
  photoURL?: string;
  embedding?: number[];
  totalAbsences: number;
  absencesNonJustifiees: number;
  createdAt?: Date;
}

export interface FaceMatchResult {
  studentId: string;
  name: string;
  confidence: number;
  bbox?: [number, number, number, number];
}

export interface FaceDetectionOverlay {
  bbox: [number, number, number, number];
  label?: string;
  confidence?: number;
  /** ok = reconnu, warn = attente, spoof = photo / écran refusé */
  variant?: 'ok' | 'warn' | 'spoof';
}
