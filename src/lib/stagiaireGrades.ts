import {
  computeOverallAverage,
  getGradeDisplayRows,
  MODULE_VALIDATION_SEUIL,
  moduleGradeStatus,
  normalizeModuleGrade,
  type ModuleGradeStatus,
} from '@/lib/moduleGrades';
import { appreciationFromNote } from '@/lib/utils';
import type { ModuleGrade } from '@/types';

export { MODULE_VALIDATION_SEUIL, computeOverallAverage, moduleGradeStatus };
export type { ModuleGradeStatus };

export const NOTES_SEEN_KEY = 'cmc-notes-seen-at';

export const APPRECIATION_LABELS: Record<string, string> = {
  excellent: 'Excellent',
  tresBien: 'Très bien',
  bien: 'Bien',
  passable: 'Passable',
  insuffisant: 'Insuffisant',
};

export function labelAppreciation(value: number): string {
  return APPRECIATION_LABELS[appreciationFromNote(value)] ?? '—';
}

export function scoreBadgeVariant(
  score: number | null
): 'success' | 'info' | 'danger' | 'neutral' {
  if (score === null || !Number.isFinite(score)) return 'neutral';
  if (score >= MODULE_VALIDATION_SEUIL) return 'success';
  return 'danger';
}

export function getGradeUpdatedTime(g: ModuleGrade): number {
  return new Date(g.updatedAt).getTime();
}

export function getNotesSeenAt(): number {
  return Number(localStorage.getItem(NOTES_SEEN_KEY) || 0);
}

export function markNotesSeen(grades: ModuleGrade[]): void {
  if (grades.length === 0) return;
  const latest = Math.max(...grades.map(getGradeUpdatedTime));
  localStorage.setItem(NOTES_SEEN_KEY, String(latest));
}

export function hasUnreadGrades(grades: ModuleGrade[]): boolean {
  const seen = getNotesSeenAt();
  return grades.some((g) => getGradeUpdatedTime(g) > seen);
}

export function getUnreadGradeUpdates(grades: ModuleGrade[]): ModuleGrade[] {
  const seen = getNotesSeenAt();
  return grades.filter((g) => getGradeUpdatedTime(g) > seen);
}

export function formatEfmDisplay(efm: number | null, efmAbsent?: boolean): string {
  const rows = getGradeDisplayRows(
    normalizeModuleGrade({
      id: '_',
      cef: '',
      stagiaireId: '',
      moduleId: '',
      moduleCode: '',
      moduleName: '',
      anneeFormation: 2,
      academicYear: '',
      groupeId: '',
      poleId: '',
      cc1: null,
      cc2: null,
      cc3: null,
      efm,
      efmAbsent,
      moyenneControles: null,
      moyenneModule: null,
      published: true,
      formateurId: '',
      updatedAt: new Date(),
    })
  );
  return rows.find((r) => r.label === 'EFM')?.value ?? '—';
}

export { buildReclamationMessagePrefill as buildReclamationMessage } from '@/lib/gradeReclamation';
