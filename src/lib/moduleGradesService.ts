import { doc, setDoc, writeBatch, Timestamp } from 'firebase/firestore';
import { db, isDemoMode } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/constants';
import { normalizeModuleGrade } from '@/lib/moduleGrades';
import { loadStoredGrades, saveStoredGrades, reviveDates } from '@/lib/demoStorage';
import { getDemoCollection } from '@/lib/demoData';
import type { ModuleGrade } from '@/types';

export function gradeDocKey(g: Pick<ModuleGrade, 'stagiaireId' | 'moduleCode' | 'anneeFormation'>): string {
  return `${g.stagiaireId}_${g.moduleCode}_a${g.anneeFormation ?? 2}`;
}

function mergeGrades(base: ModuleGrade[], stored: ModuleGrade[]): ModuleGrade[] {
  const map = new Map(base.map((g) => [gradeDocKey(g), g]));
  for (const g of stored) {
    map.set(gradeDocKey(g), g);
  }
  return [...map.values()];
}

export function getAllModuleGrades(): ModuleGrade[] {
  const base = getDemoCollection<ModuleGrade>(COLLECTIONS.moduleGrades);
  if (!isDemoMode) return base;
  const stored = reviveDates<ModuleGrade>(loadStoredGrades<ModuleGrade>(), ['updatedAt']);
  return mergeGrades(base, stored);
}

export function getModuleGradesForGroupe(
  groupeId: string,
  moduleCode: string
): ModuleGrade[] {
  return getModuleGradesForClass(groupeId, moduleCode, 2);
}

export function getModuleGradesForClass(
  groupeId: string,
  moduleCode: string,
  anneeFormation: ModuleGrade['anneeFormation']
): ModuleGrade[] {
  return getAllModuleGrades().filter(
    (g) =>
      g.groupeId === groupeId &&
      g.moduleCode === moduleCode &&
      (g.anneeFormation ?? 2) === anneeFormation
  );
}

export function buildGradeId(
  stagiaireId: string,
  moduleCode: string,
  anneeFormation: ModuleGrade['anneeFormation'] = 2
): string {
  return gradeDocKey({ stagiaireId, moduleCode, anneeFormation });
}

export function enrichGrade(
  partial: Omit<ModuleGrade, 'moyenneControles' | 'moyenneModule' | 'id'> & { id?: string }
): ModuleGrade {
  const anneeFormation = partial.anneeFormation ?? 2;
  return normalizeModuleGrade({
    ...partial,
    anneeFormation,
    id:
      partial.id ??
      buildGradeId(partial.stagiaireId, partial.moduleCode, anneeFormation),
    updatedAt: partial.updatedAt ?? new Date(),
  });
}

export async function saveModuleGrades(grades: ModuleGrade[]): Promise<void> {
  const enriched = grades.map((g) => enrichGrade(g));

  if (isDemoMode) {
    const others = loadStoredGrades<ModuleGrade>().filter(
      (s) =>
        !enriched.some((e) => gradeDocKey(e) === gradeDocKey(s))
    );
    const toStore = [
      ...others,
      ...enriched.map((g) => ({ ...g, updatedAt: g.updatedAt.toISOString() })),
    ];
    saveStoredGrades(toStore);
    window.dispatchEvent(new Event('cmc-grades-updated'));
    return;
  }

  const batch = writeBatch(db);
  for (const g of enriched) {
    const ref = doc(db, COLLECTIONS.moduleGrades, g.id!);
    batch.set(ref, {
      ...g,
      updatedAt: Timestamp.fromDate(
        g.updatedAt instanceof Date ? g.updatedAt : new Date(g.updatedAt)
      ),
    });
  }
  await batch.commit();
}

export async function saveSingleModuleGrade(grade: ModuleGrade): Promise<void> {
  const g = enrichGrade(grade);
  if (isDemoMode) {
    const all = getAllModuleGrades().filter((x) => x.id !== g.id);
    await saveModuleGrades([...all, g]);
    return;
  }
  await setDoc(doc(db, COLLECTIONS.moduleGrades, g.id!), {
    ...g,
    updatedAt: Timestamp.fromDate(
      g.updatedAt instanceof Date ? g.updatedAt : new Date(g.updatedAt)
    ),
  });
}
