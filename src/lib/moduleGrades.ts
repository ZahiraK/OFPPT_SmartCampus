import { academicYearForFormation } from '@/lib/academicYear';
import {
  computeModuleGradeFields,
  efmSur20,
  finiteOrNull,
  formatCcDisplay,
  formatMoyenne,
  parseGradeRowInput,
  type GradeRowInput,
} from '@/lib/grades';
import type { ModuleGrade } from '@/types';

export const MODULE_VALIDATION_SEUIL = 10;

export type ModuleGradeStatus = 'complet' | 'en_cours';

export function hasGradeInput(g: Pick<
  ModuleGrade,
  'cc1' | 'cc2' | 'cc3' | 'cc1Absent' | 'cc2Absent' | 'cc3Absent' | 'efmAbsent' | 'efm'
>): boolean {
  return !!(
    g.cc1 !== null ||
    g.cc2 !== null ||
    g.cc3 !== null ||
    g.efm !== null ||
    g.cc1Absent ||
    g.cc2Absent ||
    g.cc3Absent ||
    g.efmAbsent
  );
}

export function rowHasInput(row: GradeRowInput): boolean {
  return !!(
    row.cc1.trim() ||
    row.cc2.trim() ||
    row.cc3.trim() ||
    row.efm.trim() ||
    row.cc1Absent ||
    row.cc2Absent ||
    row.cc3Absent ||
    row.efmAbsent
  );
}

/** Même règle formateur / stagiaire : CC1–CC3 + EFM renseignés (note ou Absent) → complet. */
export function moduleGradeStatus(g: ModuleGrade): ModuleGradeStatus {
  const norm = normalizeModuleGrade(g);
  if (!hasGradeInput(norm)) return 'en_cours';
  const slot = (v: number | null, absent?: boolean) => v !== null || !!absent;
  if (
    slot(norm.cc1, norm.cc1Absent) &&
    slot(norm.cc2, norm.cc2Absent) &&
    slot(norm.cc3, norm.cc3Absent) &&
    slot(norm.efm, norm.efmAbsent)
  ) {
    return 'complet';
  }
  return 'en_cours';
}

export function isModuleValidated(moyenneModule: number | null | undefined): boolean {
  const m = finiteOrNull(moyenneModule);
  return m !== null && m >= MODULE_VALIDATION_SEUIL;
}

export function computeOverallAverage(grades: ModuleGrade[]): {
  average: string;
  completeCount: number;
  totalCount: number;
} {
  const complete = grades.filter((g) => moduleGradeStatus(g) === 'complet');
  if (complete.length === 0) {
    return { average: '—', completeCount: 0, totalCount: grades.length };
  }
  const avg =
    complete.reduce((s, g) => s + (finiteOrNull(g.moyenneModule) ?? 0), 0) /
    complete.length;
  return {
    average: formatMoyenne(avg),
    completeCount: complete.length,
    totalCount: grades.length,
  };
}

type ModuleGradeInput = Omit<ModuleGrade, 'moyenneControles' | 'moyenneModule'> & {
  moyenneControles?: number | null;
  moyenneModule?: number | null;
};

/** Recalcule moyennes OFPPT à partir des CC/EFM (source unique pour affichage et publication). */
export function normalizeModuleGrade(g: ModuleGradeInput): ModuleGrade {
  const anneeFormation = g.anneeFormation ?? 2;
  const computed = computeModuleGradeFields(
    finiteOrNull(g.cc1),
    finiteOrNull(g.cc2),
    finiteOrNull(g.cc3),
    finiteOrNull(g.efm),
    g.cc1Absent,
    g.cc2Absent,
    g.cc3Absent,
    g.efmAbsent
  );
  return {
    ...g,
    anneeFormation,
    academicYear: g.academicYear ?? academicYearForFormation(anneeFormation),
    ...computed,
  };
}

export function buildModuleGradeFromRow(
  meta: Omit<ModuleGrade, 'moyenneControles' | 'moyenneModule' | 'cc1' | 'cc2' | 'cc3' | 'efm' | 'cc1Absent' | 'cc2Absent' | 'cc3Absent' | 'efmAbsent'>,
  row: GradeRowInput
): ModuleGrade {
  const parsed = parseGradeRowInput(row);
  return normalizeModuleGrade({
    ...meta,
    ...parsed,
  });
}

export interface GradeDisplayRow {
  label: string;
  value: string;
  sub?: string;
  absent?: boolean;
}

export function getGradeDisplayRows(grade: ModuleGrade): GradeDisplayRow[] {
  const g = normalizeModuleGrade(grade);
  return [
    {
      label: 'CC1',
      value: `${formatCcDisplay(g.cc1, g.cc1Absent)}/20`,
      absent: g.cc1Absent,
    },
    {
      label: 'CC2',
      value: `${formatCcDisplay(g.cc2, g.cc2Absent)}/20`,
      absent: g.cc2Absent,
    },
    {
      label: 'CC3',
      value: `${formatCcDisplay(g.cc3, g.cc3Absent)}/20`,
      absent: g.cc3Absent,
    },
    {
      label: 'EFM',
      value: g.efmAbsent ? 'Absent' : finiteOrNull(g.efm) !== null ? `${g.efm}/40` : '—',
      absent: g.efmAbsent,
      sub: (() => {
        if (g.efmAbsent) return '(0/20 dans la moyenne)';
        const sur20 = efmSur20(g.efm);
        return sur20 !== null ? `(${formatMoyenne(sur20)}/20)` : undefined;
      })(),
    },
  ];
}

export function getMoyennesDisplay(grade: ModuleGrade) {
  const g = normalizeModuleGrade(grade);
  return {
    moyenneControles: formatMoyenne(g.moyenneControles),
    moyenneModule: formatMoyenne(g.moyenneModule),
    moyenneModuleNum: finiteOrNull(g.moyenneModule),
    status: moduleGradeStatus(g),
    validated: isModuleValidated(g.moyenneModule),
  };
}
