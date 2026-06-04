import type {
  Session,
  Note,
  Presence,
  Demande,
  LostItem,
  Terrain,
  CoursFile,
  Evenement,
  ModuleGrade,
  StagiaireRef,
  Groupe,
} from '@/types';
import {
  ACADEMIC_YEAR,
  COLLECTIONS,
  DEMO_GROUPE_ID,
  DEMO_MODULE,
  getModuleCatalogItem,
} from './constants';
import { DEMO_GROUP_STAGIAIRES } from './demoStagiaires';
import { digitalGroupeToGroupe, listDigitalGroupes } from './edtCatalog';
import { computeModuleGradeFields } from './grades';
import {
  loadStoredCours,
  loadStoredDemandes,
  loadStoredGrades,
  reviveDates,
} from './demoStorage';
import { loadStoredEdtSessions } from './edtStorage';
import { loadStoredEvenements } from './evenementsService';

const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0);

const sessions: Session[] = [
  {
    id: 'sess-1',
    moduleId: DEMO_MODULE.id,
    moduleName: DEMO_MODULE.name,
    formateurId: 'form-001',
    formateurName: 'Karim Bennani',
    groupeId: 'grp-digital-1',
    salle: 'Salle A12',
    dateTime: new Date(today),
    duration: 2,
    type: 'présentiel',
    poleId: 'pole-digital',
  },
  {
    id: 'sess-2',
    moduleId: 'mod-m203',
    moduleName: 'Gestion des données',
    formateurId: 'form-002',
    formateurName: 'Fatima Zahra',
    groupeId: 'grp-digital-1',
    salle: 'Lab B03',
    dateTime: new Date(today.getTime() + 3 * 3600000),
    duration: 2,
    type: 'online',
    poleId: 'pole-digital',
  },
  {
    id: 'sess-3',
    moduleId: 'mod-lang',
    moduleName: 'Langues & Soft Skills',
    formateurId: 'form-003',
    formateurName: 'Ahmed Tazi',
    groupeId: 'grp-digital-1',
    salle: 'Salle C01',
    dateTime: new Date(today.getTime() + 5 * 3600000),
    duration: 1,
    type: 'langues',
    poleId: 'pole-digital',
  },
];

const notes: Note[] = [
  {
    id: 'n1',
    stagiaireId: 'stag-001',
    moduleId: DEMO_MODULE.id,
    moduleName: DEMO_MODULE.name,
    type: 'Contrôle continu',
    value: 15,
    formateurId: 'form-001',
    date: new Date(now.getTime() - 7 * 86400000),
    appreciation: 'bien',
  },
  {
    id: 'n2',
    stagiaireId: 'stag-001',
    moduleId: DEMO_MODULE.id,
    moduleName: DEMO_MODULE.name,
    type: 'Projet',
    value: 17,
    formateurId: 'form-001',
    date: new Date(now.getTime() - 14 * 86400000),
    appreciation: 'tresBien',
  },
  {
    id: 'n3',
    stagiaireId: 'stag-001',
    moduleId: 'mod-m203',
    moduleName: 'Gestion des données',
    type: 'Examen',
    value: 13,
    formateurId: 'form-002',
    date: new Date(now.getTime() - 10 * 86400000),
    appreciation: 'bien',
  },
];

const presences: Presence[] = [
  {
    id: 'p1',
    stagiaireId: 'stag-001',
    sessionId: 'sess-1',
    moduleName: 'Développement Web',
    status: 'présent',
    method: 'facial',
    timestamp: new Date(now.getTime() - 2 * 86400000),
  },
  {
    id: 'p2',
    stagiaireId: 'stag-001',
    sessionId: 'sess-2',
    moduleName: 'Bases de données',
    status: 'absent',
    method: 'manual',
    timestamp: new Date(now.getTime() - 1 * 86400000),
  },
  {
    id: 'p3',
    stagiaireId: 'stag-001',
    sessionId: 'sess-3',
    moduleName: 'Développer en front-end',
    status: 'présent',
    method: 'facial',
    timestamp: new Date(now.getTime() - 5 * 86400000),
  },
  {
    id: 'p4',
    stagiaireId: 'stag-001',
    sessionId: 'sess-online',
    moduleName: 'Anglais technique',
    status: 'présent',
    method: 'manual',
    timestamp: new Date(now.getTime() - 3 * 86400000),
  },
];

const demandes: Demande[] = [
  {
    id: 'd1',
    stagiaireId: 'stag-001',
    stagiaireName: 'Amina Benjelloun',
    type: 'Attestation',
    message: "Demande d'attestation de scolarité pour l'année 2025-2026.",
    status: 'pending',
    createdAt: new Date(now.getTime() - 2 * 86400000),
  },
  {
    id: 'd2',
    stagiaireId: 'stag-004',
    stagiaireName: 'Youssef El Amrani',
    type: 'Réclamation',
    message:
      'Réclamation de note — M205 (Développement Web Full Stack)\n' +
      'Année : 2025-2026 · Élément contesté : Contrôle continu 2 (CC2)\n\n' +
      'Motif :\nJe pense que ma note CC2 ne correspond pas à ma copie corrigée en classe.',
    status: 'pending',
    createdAt: new Date(now.getTime() - 1 * 86400000),
    formateurId: 'form-001',
    groupeId: DEMO_GROUPE_ID,
    poleId: 'pole-digital',
    gradeReclamation: {
      gradeId: 'stag-004_M205_a2',
      moduleCode: 'M205',
      moduleName: 'Développement Web Full Stack',
      academicYear: '2025-2026',
      anneeFormation: 2,
      target: 'cc2',
      snapshot: {
        cc1: '14/20',
        cc2: '11/20',
        cc3: '13/20',
        efm: '32/40',
        moyenneControles: '12.67/20',
        moyenneModule: '13.33/20',
      },
    },
  },
];

// CEF par stagiaire (données jury)
const CEF: Record<string, string> = Object.fromEntries(
  DEMO_GROUP_STAGIAIRES.map((s) => [s.id, s.cef])
);

const lostItems: LostItem[] = [
  {
    id: 'lf1',
    stagiaireId: 'stag-001',
    photoURL: '',
    description: 'Casque Bluetooth noir',
    tags: ['électronique', 'audio', 'noir'],
    status: 'perdu',
    createdAt: new Date(now.getTime() - 2 * 86400000),
  },
  {
    id: 'lf2',
    stagiaireId: 'stag-002',
    photoURL: '',
    description: 'Clés avec porte-clés CMC',
    tags: ['clés', 'métal'],
    status: 'trouvé',
    createdAt: new Date(now.getTime() - 5 * 86400000),
  },
];

const terrains: Terrain[] = [
  {
    id: 't1',
    name: 'Terrain Football',
    capacity: 22,
    available: true,
    sport: 'football',
    imageUrl: '/terrains/football.jpg',
  },
  {
    id: 't2',
    name: 'Terrain Basket',
    capacity: 10,
    available: true,
    sport: 'basketball',
    imageUrl: '/terrains/basketball.jpg',
  },
  {
    id: 't3',
    name: 'Terrain Volley',
    capacity: 12,
    available: true,
    sport: 'volleyball',
    imageUrl: '/terrains/volleyball.jpg',
  },
];

const cours: CoursFile[] = [
  {
    id: 'c1',
    classId: 'cls-dev101',
    groupeCode: 'DEV101',
    moduleId: 'mod-react',
    moduleName: 'React',
    name: 'Introduction React.pdf',
    type: 'cours',
    uploadDate: new Date(now.getTime() - 5 * 86400000),
    formateurName: 'Karim Bennani',
  },
  {
    id: 'c2',
    classId: 'cls-dev101',
    groupeCode: 'DEV101',
    moduleId: 'mod-react',
    moduleName: 'React',
    name: 'TP Hooks.zip',
    type: 'tp',
    uploadDate: new Date(now.getTime() - 3 * 86400000),
    formateurName: 'Karim Bennani',
  },
  {
    id: 'ann-demo-1',
    classId: 'cls-dev101',
    groupeCode: 'DEV101',
    moduleId: 'mod-react',
    moduleName: 'React',
    name: 'Séance annulée — React',
    type: 'announcement',
    content:
      'La séance de demain 9h00 est annulée (formateur indisponible). Reprise lundi à la même heure en salle A12.',
    uploadDate: new Date(now.getTime() - 1 * 86400000),
    formateurName: 'Karim Bennani',
  },
  {
    id: 'tp-react-2',
    classId: 'cls-dev101',
    groupeCode: 'DEV101',
    moduleId: 'mod-react',
    moduleName: 'React',
    name: 'TP — Composants React (à rendre vendredi).zip',
    type: 'tp',
    uploadDate: new Date(now.getTime() - 2 * 86400000),
    formateurName: 'Karim Bennani',
  },
  {
    id: 'c-db-1',
    classId: 'cls-dev101',
    groupeCode: 'DEV101',
    moduleId: 'mod-db',
    moduleName: 'BDD',
    name: 'Modèle relationnel — Cours 1.pdf',
    type: 'cours',
    uploadDate: new Date(now.getTime() - 4 * 86400000),
    formateurName: 'Fatima Zahra',
  },
  {
    id: 'ann-en-1',
    classId: 'cls-dev101',
    groupeCode: 'DEV101',
    moduleId: 'mod-english',
    moduleName: 'English',
    name: 'Exam oral — date confirmée',
    type: 'announcement',
    content: 'Oral examination on Friday 10h00, room C02. Prepare your 5-minute presentation.',
    uploadDate: new Date(now.getTime() - 12 * 3600000),
    formateurName: 'Sarah Mitchell',
  },
  {
    id: 'tp-en-1',
    classId: 'cls-dev101',
    groupeCode: 'DEV101',
    moduleId: 'mod-english',
    moduleName: 'English',
    name: 'TP — Technical vocabulary.docx',
    type: 'tp',
    uploadDate: new Date(now.getTime() - 6 * 3600000),
    formateurName: 'Sarah Mitchell',
  },
];

function buildModuleGrade(
  partial: Omit<ModuleGrade, 'moyenneControles' | 'moyenneModule' | 'updatedAt'> & {
    updatedAt?: Date;
  }
): ModuleGrade {
  const computed = computeModuleGradeFields(
    partial.cc1,
    partial.cc2,
    partial.cc3,
    partial.efm,
    partial.cc2Absent,
    partial.cc3Absent
  );
  return {
    ...partial,
    ...computed,
    updatedAt: partial.updatedAt ?? new Date(),
  };
}

const moduleGrades: ModuleGrade[] = [
  buildModuleGrade({
    id: 'stag-001_M101_a1',
    cef: CEF['stag-001'],
    stagiaireId: 'stag-001',
    moduleId: 'mod-m101',
    moduleCode: 'M101',
    moduleName: getModuleCatalogItem('M101')!.name,
    anneeFormation: 1,
    academicYear: '2024-2025',
    groupeId: DEMO_GROUPE_ID,
    poleId: 'pole-digital',
    cc1: 14,
    cc2: 15,
    cc3: 14,
    efm: 28,
    published: true,
    formateurId: 'form-001',
    updatedAt: new Date(now.getTime() - 200 * 86400000),
  }),
  buildModuleGrade({
    id: 'stag-004_M205_a2',
    cef: CEF['stag-004'],
    stagiaireId: 'stag-004',
    moduleId: DEMO_MODULE.id,
    moduleCode: DEMO_MODULE.code,
    moduleName: DEMO_MODULE.name,
    anneeFormation: 2,
    academicYear: ACADEMIC_YEAR,
    groupeId: DEMO_GROUPE_ID,
    poleId: 'pole-digital',
    cc1: 14,
    cc2: 11,
    cc3: 13,
    efm: 32,
    published: true,
    formateurId: 'form-001',
  }),
  buildModuleGrade({
    id: 'stag-001_M203_a2',
    cef: CEF['stag-001'],
    stagiaireId: 'stag-001',
    moduleId: 'mod-m203',
    moduleCode: 'M203',
    moduleName: getModuleCatalogItem('M203')!.name,
    anneeFormation: 2,
    academicYear: ACADEMIC_YEAR,
    groupeId: DEMO_GROUPE_ID,
    poleId: 'pole-digital',
    cc1: 17,
    cc2: 18,
    cc3: 16,
    efm: 34,
    published: true,
    formateurId: 'form-001',
    updatedAt: new Date(now.getTime() - 14 * 86400000),
  }),
  buildModuleGrade({
    id: 'stag-001_M207_a2',
    cef: CEF['stag-001'],
    stagiaireId: 'stag-001',
    moduleId: 'mod-m207',
    moduleCode: 'M207',
    moduleName: getModuleCatalogItem('M207')!.name,
    anneeFormation: 2,
    academicYear: ACADEMIC_YEAR,
    groupeId: DEMO_GROUPE_ID,
    poleId: 'pole-digital',
    cc1: 15,
    cc2: null,
    cc3: null,
    efm: null,
    published: true,
    formateurId: 'form-001',
    updatedAt: new Date(now.getTime() - 2 * 86400000),
  }),
  buildModuleGrade({
    id: 'stag-002_M205_a2',
    cef: CEF['stag-002'],
    stagiaireId: 'stag-002',
    moduleId: DEMO_MODULE.id,
    moduleCode: DEMO_MODULE.code,
    moduleName: DEMO_MODULE.name,
    anneeFormation: 2,
    academicYear: ACADEMIC_YEAR,
    groupeId: DEMO_GROUPE_ID,
    poleId: 'pole-digital',
    cc1: 18,
    cc2: 19,
    cc3: 17,
    efm: 35.5,
    published: false,
    formateurId: 'form-001',
  }),
];

const evenements: Evenement[] = [
  {
    id: 'ev-past',
    title: 'Portes ouvertes (passé)',
    date: new Date(now.getTime() - 14 * 86400000),
    description: 'Ne doit pas apparaître côté stagiaire',
    location: 'Hall principal',
  },
  {
    id: 'ev-mini-can',
    title: "Matchs d'ouverture — Mini CAN 2026",
    date: new Date('2026-07-04T16:00:00'),
    poleId: 'pole-digital',
    posterUrl: '/events/mini-can-2026.png',
    description:
      "CESAM Africa Cup of Nations Tanger 26 — Maroc vs Guinée équatoriale (16h), Mali vs Guinée (17h10). #MINI CAN 2026",
    location: 'Terrain CMC',
  },
  {
    id: 'ev-terre',
    title: 'Journée Mondiale de la Terre',
    date: new Date('2026-07-22T10:30:00'),
    posterUrl: '/events/journee-terre.png',
    description:
      'La CMC nous rassemble, agissons ensemble. Célébration de la Journée Mondiale de la Terre au campus.',
    location: 'CMC Tanger — Pôle agriculture',
  },
  {
    id: 'ev-quran',
    title: 'مسابقة تجويد القرآن',
    date: new Date('2026-08-19T10:20:00'),
    posterUrl: '/events/concours-quran.png',
    description:
      'Deuxième édition de la compétition de récitation et de tajwid du Coran. Inscriptions ouvertes — Amphi théâtre.',
    location: 'Amphi théâtre',
  },
];

const activity = [
  { id: 'a1', text: 'Nouvelle séance publiée — Groupe Digital 1', time: new Date() },
  { id: 'a2', text: 'Demande traitée — Attestation stagiaire', time: new Date(Date.now() - 3600000) },
];

const DEMO_GROUPES: Groupe[] = [
  {
    id: DEMO_GROUPE_ID,
    name: 'Groupe Digital 1',
    filiereId: 'fil-digital-dev',
    poleId: 'pole-digital',
  },
  {
    id: 'grp-digital-2',
    name: 'Groupe Digital 2',
    filiereId: 'fil-digital-dev',
    poleId: 'pole-digital',
  },
];

const STAGIAIRES: StagiaireRef[] = DEMO_GROUP_STAGIAIRES;

function mergeByKey<T extends { id?: string }>(
  base: T[],
  stored: T[],
  keyFn: (t: T) => string
): T[] {
  const map = new Map(base.map((item) => [keyFn(item), item]));
  for (const item of stored) map.set(keyFn(item), item);
  return [...map.values()];
}

const DEMO_MAP: Record<string, unknown[]> = {
  [COLLECTIONS.sessions]: sessions,
  [COLLECTIONS.notes]: notes,
  [COLLECTIONS.moduleGrades]: moduleGrades,
  [COLLECTIONS.presences]: presences,
  [COLLECTIONS.demandes]: demandes,
  [COLLECTIONS.lostItems]: lostItems,
  [COLLECTIONS.terrains]: terrains,
  [COLLECTIONS.cours]: cours,
  [COLLECTIONS.evenements]: evenements,
  [COLLECTIONS.activity]: activity,
  stagiaires: STAGIAIRES,
};

export function getDemoCollection<T>(name: string): T[] {
  if (name === COLLECTIONS.moduleGrades) {
    const stored = reviveDates<ModuleGrade>(loadStoredGrades<ModuleGrade>(), ['updatedAt']);
    return mergeByKey(
      moduleGrades,
      stored,
      (g) => g.id ?? `${g.stagiaireId}_${g.moduleCode}_a${g.anneeFormation ?? 2}`
    ) as T[];
  }
  if (name === COLLECTIONS.cours) {
    const stored = reviveDates<CoursFile>(loadStoredCours<CoursFile>(), ['uploadDate']);
    return mergeByKey(cours, stored, (c) => c.id) as T[];
  }
  if (name === COLLECTIONS.demandes) {
    const stored = reviveDates<Demande>(loadStoredDemandes<Demande>(), ['createdAt']);
    return mergeByKey(demandes, stored, (d) => d.id) as T[];
  }
  if (name === COLLECTIONS.evenements) {
    const stored = reviveDates<Evenement>(loadStoredEvenements(), ['date']);
    return mergeByKey(evenements, stored, (e) => e.id) as T[];
  }
  if (name === COLLECTIONS.sessions) {
    const stored = reviveDates<Session>(loadStoredEdtSessions(), ['dateTime']);
    if (stored.length) return mergeByKey(sessions, stored, (s) => s.id) as T[];
  }
  return (DEMO_MAP[name] ?? []) as T[];
}

export function getDemoStagiaires(): StagiaireRef[] {
  return STAGIAIRES;
}

export function getDemoGroupesForPole(poleId: string): Groupe[] {
  if (poleId !== 'pole-digital') {
    return DEMO_GROUPES.filter((g) => g.poleId === poleId);
  }
  const byId = new Map<string, Groupe>();
  for (const g of DEMO_GROUPES.filter((g) => g.poleId === poleId)) {
    byId.set(g.id, g);
  }
  for (const def of listDigitalGroupes()) {
    byId.set(def.groupeId, digitalGroupeToGroupe(def));
  }
  return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

export function getDemoSessionsForWeek(): Session[] {
  const weekSessions: Session[] = [];
  const modules = ['Développement Web', 'Bases de données', 'IA & ML', 'Langues & Soft Skills'];
  const types: Session['type'][] = ['présentiel', 'online', 'langues', 'présentiel'];
  for (let day = 0; day < 6; day++) {
    for (let slot = 0; slot < 3; slot++) {
      const d = new Date(today);
      d.setDate(d.getDate() - d.getDay() + 1 + day);
      d.setHours(8 + slot * 3, 0, 0, 0);
      weekSessions.push({
        id: `week-${day}-${slot}`,
        moduleId: `mod-${slot}`,
        moduleName: modules[slot % modules.length],
        formateurId: 'form-001',
        formateurName: 'Karim Bennani',
        groupeId: 'grp-digital-1',
        salle: `Salle ${String.fromCharCode(65 + slot)}${10 + day}`,
        dateTime: d,
        duration: 2,
        type: types[slot % types.length],
        poleId: 'pole-digital',
      });
    }
  }
  return weekSessions;
}
