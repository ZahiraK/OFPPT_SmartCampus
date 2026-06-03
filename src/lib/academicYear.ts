import { ACADEMIC_YEAR } from '@/lib/constants';
import { computeOverallAverage } from '@/lib/stagiaireGrades';
import type { AnneeFormation, ModuleGrade, User } from '@/types';

export const DEFAULT_ACADEMIC_YEAR = ACADEMIC_YEAR;

export function academicYearForFormation(annee: AnneeFormation): string {
  return annee === 1 ? '2024-2025' : ACADEMIC_YEAR;
}

export function labelAnneeFormation(annee: AnneeFormation): string {
  return annee === 1 ? '1ère année' : '2ème année';
}

export function getStagiaireAnneeCourante(user: User | null): AnneeFormation {
  return user?.anneeFormation ?? 2;
}

export function filterGradesByAnnee(
  grades: ModuleGrade[],
  annee: AnneeFormation
): ModuleGrade[] {
  return grades.filter((g) => (g.anneeFormation ?? 2) === annee);
}

export function filterGradesByAcademicYear(
  grades: ModuleGrade[],
  academicYear: string
): ModuleGrade[] {
  return grades.filter((g) => (g.academicYear ?? DEFAULT_ACADEMIC_YEAR) === academicYear);
}

export function getYearReleveSummary(grades: ModuleGrade[]) {
  const { average, completeCount, totalCount } = computeOverallAverage(grades);
  const validated = grades.filter(
    (g) => {
      const m = g.moyenneModule;
      return m !== null && Number.isFinite(m) && m >= 10;
    }
  ).length;
  return {
    moyenneAnnuelle: average,
    modulesComplets: completeCount,
    modulesTotal: totalCount,
    modulesValides: validated,
    peutExporter: completeCount > 0,
  };
}

export interface ReleveExportMeta {
  cef: string;
  displayName: string;
  filiereLabel?: string;
  groupeLabel?: string;
  anneeFormation: AnneeFormation;
  academicYear: string;
}
