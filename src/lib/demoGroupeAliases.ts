import { DEMO_GROUPE_ID_CMC } from '@/lib/constants';

/** Ids Firestore / EDT équivalents pour le même groupe démo « Groupe Digital 1 » */
const DIGITAL_G1_EQUIV: string[] = [
  DEMO_GROUPE_ID_CMC,
  'grp-fil-digital-dev-1',
  'Digital-groupe1',
];

const EQUIV_SETS: string[][] = [DIGITAL_G1_EQUIV];

export function expandDemoGroupeIds(groupeId: string): string[] {
  for (const set of EQUIV_SETS) {
    if ((set as readonly string[]).includes(groupeId)) {
      return [...set];
    }
  }
  return [groupeId];
}

export function demoGroupeIdsMatch(a: string, b: string): boolean {
  if (a === b) return true;
  const expanded = expandDemoGroupeIds(a);
  return expanded.includes(b);
}

export function preferredDemoGroupeId(groupes: { id: string; name: string }[]): string {
  return (
    groupes.find((g) => g.id === DEMO_GROUPE_ID_CMC)?.id ??
    groupes.find((g) => g.name === 'Groupe Digital 1')?.id ??
    groupes[0]?.id ??
    ''
  );
}
