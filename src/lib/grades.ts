import type { CcAbsentSlot, ModuleGrade } from '@/types';

export type CcValue = number | null | 'absent';

export function finiteOrNull(n: number | string | null | undefined): number | null {
  if (n === null || n === undefined) return null;
  if (typeof n === 'string') {
    const t = n.trim();
    if (!t) return null;
    const parsed = Number(t.replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return Number.isFinite(n) ? n : null;
}

export function parseOptionalNumber(raw: string): number | null {
  const t = raw.trim();
  if (!t) return null;
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export function parseCcInput(raw: string): CcValue {
  const t = raw.trim().toLowerCase();
  if (!t) return null;
  if (t === 'absent' || t === 'a') return 'absent';
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export function ccToNumeric(value: CcValue): number {
  if (value === 'absent') return 0;
  if (value === null) return 0;
  const n = finiteOrNull(value);
  return n ?? 0;
}

export function moyenneControles(
  cc1: CcValue,
  cc2: CcValue,
  cc3: CcValue
): number | null {
  const values = [cc1, cc2, cc3];
  const hasAny = values.some((v) => v !== null);
  if (!hasAny) return null;
  let sum = 0;
  for (const v of values) sum += ccToNumeric(v);
  return finiteOrNull(round2(sum / 3));
}

export function efmSur20(efm: number | null): number | null {
  const n = finiteOrNull(efm);
  if (n === null) return null;
  return finiteOrNull(round2(n / 2));
}

export function moyenneModule(
  moyenneControlesVal: number | null,
  efm: number | null,
  efmAbsent?: boolean
): number | null {
  const moyCtrl = finiteOrNull(moyenneControlesVal);
  const efm20 = efmAbsent ? 0 : efmSur20(efm);
  if (moyCtrl === null || efm20 === null) return null;
  return finiteOrNull(round2((moyCtrl + efm20) / 2));
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computeModuleGradeFields(
  cc1: number | null,
  cc2: number | null,
  cc3: number | null,
  efm: number | null,
  cc1Absent?: boolean,
  cc2Absent?: boolean,
  cc3Absent?: boolean,
  efmAbsent?: boolean
): Pick<ModuleGrade, 'moyenneControles' | 'moyenneModule'> {
  const cc1v: CcValue = cc1Absent ? 'absent' : finiteOrNull(cc1);
  const cc2v: CcValue = cc2Absent ? 'absent' : finiteOrNull(cc2);
  const cc3v: CcValue = cc3Absent ? 'absent' : finiteOrNull(cc3);
  const efmVal = finiteOrNull(efm);
  const moyCtrl = moyenneControles(cc1v, cc2v, cc3v);
  return {
    moyenneControles: moyCtrl,
    moyenneModule: moyenneModule(moyCtrl, efmVal, efmAbsent),
  };
}

export type GradeRowInput = {
  cc1: string;
  cc2: string;
  cc3: string;
  efm: string;
  cc1Absent?: boolean;
  cc2Absent?: boolean;
  cc3Absent?: boolean;
  efmAbsent?: boolean;
};

function isAbsentToken(raw: string): boolean {
  const t = raw.trim().toLowerCase();
  return t === 'absent' || t === 'a';
}

/** Saisie grille / import : « Absent » = sans justificatif (0) ; nombre = note (ex. avec justificatif). */
export function parseGradeRowInput(row: GradeRowInput) {
  const cc1Absent = isAbsentToken(row.cc1);
  const cc2Absent = isAbsentToken(row.cc2);
  const cc3Absent = isAbsentToken(row.cc3);
  const efmAbsent = isAbsentToken(row.efm);
  const cc1 = cc1Absent ? null : parseOptionalNumber(row.cc1);
  const cc2 = cc2Absent ? null : parseOptionalNumber(row.cc2);
  const cc3 = cc3Absent ? null : parseOptionalNumber(row.cc3);
  const efm = efmAbsent ? null : parseOptionalNumber(row.efm);
  const computed = computeModuleGradeFields(
    cc1,
    cc2,
    cc3,
    efm,
    cc1Absent,
    cc2Absent,
    cc3Absent,
    efmAbsent
  );
  return {
    cc1,
    cc2,
    cc3,
    efm,
    cc1Absent,
    cc2Absent,
    cc3Absent,
    efmAbsent,
    ...computed,
  };
}

export function absentSlotsFromGrade(
  g: Pick<ModuleGrade, 'cc1Absent' | 'cc2Absent' | 'cc3Absent' | 'efmAbsent'>
): CcAbsentSlot[] {
  const slots: CcAbsentSlot[] = [];
  if (g.cc2Absent) slots.push('cc2');
  if (g.cc3Absent) slots.push('cc3');
  return slots;
}

export function formatCcDisplay(
  value: number | null | undefined,
  absent?: boolean
): string {
  if (absent) return 'Absent';
  const n = finiteOrNull(value);
  if (n === null) return '—';
  return String(n);
}

export function formatMoyenne(value: number | null | undefined): string {
  const n = finiteOrNull(value);
  if (n === null) return '—';
  return n.toFixed(2);
}
