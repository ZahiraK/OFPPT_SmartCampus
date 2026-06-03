import type {
  Session,
  Note,
  Presence,
  Demande,
  LostItem,
  Terrain,
  CoursFile,
  Paiement,
  Evenement,
} from '@/types';
import { COLLECTIONS } from './constants';

const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0);

const sessions: Session[] = [
  {
    id: 'sess-1',
    moduleId: 'mod-web',
    moduleName: 'Développement Web',
    formateurId: 'form-001',
    formateurName: 'Karim Bennani',
    groupeId: 'cls-dev101',
    groupeName: 'DEV101',
    salle: 'Salle A12',
    dateTime: new Date(today),
    duration: 2,
    type: 'présentiel',
    poleId: 'pole-digital',
  },
  {
    id: 'sess-2',
    moduleId: 'mod-db',
    moduleName: 'Bases de données',
    formateurId: 'form-002',
    formateurName: 'Fatima Zahra',
    groupeId: 'cls-dev202',
    groupeName: 'DEV202',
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
    groupeId: 'cls-dev101',
    groupeName: 'DEV101',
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
    moduleId: 'mod-web',
    moduleName: 'Développement Web',
    type: 'Contrôle continu',
    value: 15,
    formateurId: 'form-001',
    date: new Date(now.getTime() - 7 * 86400000),
    appreciation: 'bien',
  },
  {
    id: 'n2',
    stagiaireId: 'stag-001',
    moduleId: 'mod-web',
    moduleName: 'Développement Web',
    type: 'Projet',
    value: 17,
    formateurId: 'form-001',
    date: new Date(now.getTime() - 14 * 86400000),
    appreciation: 'tresBien',
  },
  {
    id: 'n3',
    stagiaireId: 'stag-001',
    moduleId: 'mod-db',
    moduleName: 'Bases de données',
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
    type: 'Attestation',
    message: "Demande d'attestation de scolarité",
    status: 'processing',
    createdAt: new Date(now.getTime() - 3 * 86400000),
  },
  {
    id: 'd2',
    stagiaireId: 'stag-001',
    type: 'Réclamation',
    message: 'Erreur sur ma note de contrôle',
    status: 'pending',
    createdAt: new Date(now.getTime() - 1 * 86400000),
  },
];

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
  { id: 't1', name: 'Terrain Football', capacity: 22, available: true },
  { id: 't2', name: 'Terrain Basket', capacity: 10, available: true },
  { id: 't3', name: 'Salle Polyvalente', capacity: 40, available: false },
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
    id: 'asgn-demo-1',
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
    id: 'asgn-en-1',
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

const paiements: Paiement[] = [
  {
    id: 'pay1',
    stagiaireId: 'stag-001',
    date: new Date(now.getTime() - 30 * 86400000),
    type: 'Frais de scolarité',
    montant: 2500,
    status: 'paid',
  },
  {
    id: 'pay2',
    stagiaireId: 'stag-001',
    date: new Date(now.getTime() - 60 * 86400000),
    type: 'Inscription',
    montant: 500,
    status: 'paid',
  },
];

const evenements: Evenement[] = [
  {
    id: 'ev1',
    title: 'Forum Emploi CMC',
    date: new Date(now.getTime() + 7 * 86400000),
    poleId: 'pole-digital',
    description: 'Rencontre avec entreprises partenaires',
  },
];

const activity = [
  { id: 'a1', text: 'Nouvelle séance publiée — Groupe Digital 1', time: new Date() },
  { id: 'a2', text: 'Demande traitée — Attestation stagiaire', time: new Date(Date.now() - 3600000) },
];

const STAGIAIRES = [
  { id: 'stag-001', name: 'Youssef El Amrani', absences: 2, justified: 1 },
  { id: 'stag-002', name: 'Sara Idrissi', absences: 0, justified: 0 },
  { id: 'stag-003', name: 'Omar Benjelloun', absences: 5, justified: 2 },
  { id: 'stag-004', name: 'Nadia Alaoui', absences: 1, justified: 1 },
];

const DEMO_MAP: Record<string, unknown[]> = {
  [COLLECTIONS.sessions]: sessions,
  [COLLECTIONS.notes]: notes,
  [COLLECTIONS.presences]: presences,
  [COLLECTIONS.demandes]: demandes,
  [COLLECTIONS.lostItems]: lostItems,
  [COLLECTIONS.terrains]: terrains,
  [COLLECTIONS.cours]: cours,
  [COLLECTIONS.paiements]: paiements,
  [COLLECTIONS.evenements]: evenements,
  [COLLECTIONS.activity]: activity,
  stagiaires: STAGIAIRES,
};

export function getDemoCollection<T>(name: string): T[] {
  return (DEMO_MAP[name] ?? []) as T[];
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
