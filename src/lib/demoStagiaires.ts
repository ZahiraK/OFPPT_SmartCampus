import type { StagiaireRef } from '@/types';
import { computeModuleGradeFields, parseCcInput } from './grades';
import { DEMO_GROUPE_ID } from './constants';

/** Stagiaires du groupe Digital 1 — données cohérentes pour démo / jury */
export const DEMO_GROUP_STAGIAIRES: StagiaireRef[] = [
  {
    id: 'stag-001',
    cef: '2011041500234',
    nom: 'BENJELLOUN',
    prenom: 'AMINA',
    name: 'Amina Benjelloun',
    groupeId: DEMO_GROUPE_ID,
    poleId: 'pole-digital',
    anneeFormation: 2,
    absences: 1,
    justified: 1,
  },
  {
    id: 'stag-002',
    cef: '2009032200456',
    nom: 'AOULAD AHMIDOU',
    prenom: 'AYA',
    name: 'Aya Aoulad Ahmidou',
    groupeId: DEMO_GROUPE_ID,
    poleId: 'pole-digital',
    anneeFormation: 2,
    absences: 2,
    justified: 0,
  },
  {
    id: 'stag-003',
    cef: '2008061100789',
    nom: 'KTAIB',
    prenom: 'ZAHIRA',
    name: 'Zahira Ktaib',
    groupeId: DEMO_GROUPE_ID,
    poleId: 'pole-digital',
    anneeFormation: 2,
    absences: 0,
    justified: 0,
  },
  {
    id: 'stag-004',
    cef: '2005122400210',
    nom: 'EL OUAHABI',
    prenom: 'AYA',
    name: 'Aya El Ouhabi',
    groupeId: DEMO_GROUPE_ID,
    poleId: 'pole-digital',
    anneeFormation: 2,
    absences: 2,
    justified: 1,
  },
  {
    id: 'stag-005',
    cef: '2007021800345',
    nom: 'TAZI',
    prenom: 'IMANE',
    name: 'Imane Tazi',
    groupeId: DEMO_GROUPE_ID,
    poleId: 'pole-digital',
    anneeFormation: 2,
    absences: 3,
    justified: 2,
  },
  {
    id: 'stag-006',
    cef: '2006110900567',
    nom: 'OUAZZANI',
    prenom: 'RACHID',
    name: 'Rachid Ouazzani',
    groupeId: DEMO_GROUPE_ID,
    poleId: 'pole-digital',
    anneeFormation: 2,
    absences: 1,
    justified: 0,
  },
];

/** En-têtes fichier saisie OFPPT (DEVOWFS201-M205) */
export const DEMO_JURY_DEVOWFS_HEADERS = [
  'CEF',
  'Nom ',
  'Prénom',
  'CC1',
  'CC2',
  'CC3',
  'EFM',
] as const;

/** En-têtes export « Etat » OFPPT (identique à OFPPT_ETAT_HEADERS dans excelGrades.ts) */
export const DEMO_JURY_ETAT_HEADERS = [
  'Cef',
  'Nom & Prénom',
  'Cin',
  'Note CC1/20',
  'Note CC2/20',
  'Note CC3/20',
  'Note EFM /40',
  'Moyenne Contrôles',
  'Moyenne Module',
] as const;

/** @deprecated Alias CSV — même contenu que DEVOWFS */
export const DEMO_JURY_CSV_HEADERS = [
  'Cef',
  'Nom',
  'Prénom',
  'Note CC1/20',
  'Note CC2/20',
  'Note CC3/20',
  'Note EFM /40',
] as const;

export const DEMO_JURY_GRADES_BY_CEF: Record<string, [string, string, string, string]> = {
  '2011041500234': ['15', '14', '16', '34'],
  '2009032200456': ['13', '12', '14', '30'],
  '2008061100789': ['17', '16', '18', '36'],
  '2005122400210': ['14', '11', '13', '32'],
  '2007021800345': ['12', 'Absent', '13', '28'],
  '2006110900567': ['16', '15', '17', '35'],
};

function sortedDemoStagiaires(): StagiaireRef[] {
  return [...DEMO_GROUP_STAGIAIRES].sort((a, b) =>
    `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, 'fr')
  );
}

function gradeCellsForCef(cef: string): [string, string, string, string] {
  return DEMO_JURY_GRADES_BY_CEF[cef.replace(/\s/g, '')] ?? ['', '', '', ''];
}

/** Fichier saisie DEVOWFS — CEF + nom + notes (format hackathon) */
export function buildJuryDemoDevowfsMatrix(): string[][] {
  const rows = sortedDemoStagiaires().map((s) => {
    const g = gradeCellsForCef(s.cef);
    return [s.cef, s.nom, s.prenom, g[0], g[1], g[2], g[3]];
  });
  return [[...DEMO_JURY_DEVOWFS_HEADERS], ...rows];
}

export function computeJuryDemoEtatMoyennes(): {
  moyenneControles: number;
  moyenneModule: number;
}[] {
  return sortedDemoStagiaires().map((s) => {
    const [cc1s, cc2s, cc3s, efms] = gradeCellsForCef(s.cef);
    const cc1Absent = parseCcInput(cc1s) === 'absent';
    const cc2Absent = parseCcInput(cc2s) === 'absent';
    const cc3Absent = parseCcInput(cc3s) === 'absent';
    const cc1 = parseCcInput(cc1s);
    const cc2 = parseCcInput(cc2s);
    const cc3 = parseCcInput(cc3s);
    const efm = parseCcInput(efms);
    const fields = computeModuleGradeFields(
      cc1 === 'absent' || cc1 === null ? null : cc1,
      cc2 === 'absent' || cc2 === null ? null : cc2,
      cc3 === 'absent' || cc3 === null ? null : cc3,
      efm === 'absent' || efm === null ? null : efm,
      cc1Absent,
      cc2Absent,
      cc3Absent,
      false
    );
    return {
      moyenneControles: fields.moyenneControles ?? 0,
      moyenneModule: fields.moyenneModule ?? 0,
    };
  });
}

/** Fichier export Etat — lignes sans CEF, reliées par ordre au groupe */
export function buildJuryDemoEtatMatrix(
  moyennes: { moyenneControles: number; moyenneModule: number }[]
): string[][] {
  const sorted = sortedDemoStagiaires();
  const rows = sorted.map((s, i) => {
    const g = gradeCellsForCef(s.cef);
    const m = moyennes[i];
    return [
      '',
      '',
      '',
      g[0],
      g[1],
      g[2],
      g[3],
      m ? String(m.moyenneControles) : '',
      m ? String(m.moyenneModule) : '',
    ];
  });
  return [[...DEMO_JURY_ETAT_HEADERS], ...rows];
}

/** Fichier Etat OFPPT avec CEF + nom (import formateur Notes) */
export function buildJuryDemoEtatIdentityMatrix(): string[][] {
  const moyennes = computeJuryDemoEtatMoyennes();
  const rows = sortedDemoStagiaires().map((s, i) => {
    const g = gradeCellsForCef(s.cef);
    const m = moyennes[i];
    return [
      s.cef,
      `${s.nom} ${s.prenom}`,
      '',
      g[0],
      g[1],
      g[2],
      g[3],
      m ? String(m.moyenneControles) : '',
      m ? String(m.moyenneModule) : '',
    ];
  });
  return [[...DEMO_JURY_ETAT_HEADERS], ...rows];
}

/** Contenu CSV prêt pour import formateur (module M205, Groupe Digital 1) */
export function buildJuryDemoCsvMatrix(): string[][] {
  return buildJuryDemoDevowfsMatrix();
}

export function buildJuryDemoCsvText(): string {
  const matrix = buildJuryDemoCsvMatrix();
  return matrix
    .map((row) =>
      row
        .map((cell) => {
          const v = String(cell);
          if (v.includes(';') || v.includes('"')) return `"${v.replace(/"/g, '""')}"`;
          return v;
        })
        .join(';')
    )
    .join('\r\n');
}
