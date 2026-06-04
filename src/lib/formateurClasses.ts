export interface ClassStagiaire {
  id: string;
  name: string;
  email: string;
  presentRate: number;
  absences: number;
  lastPresence: 'présent' | 'absent';
}

export interface FormateurClass {
  id: string;
  code: string;
  title: string;
  filiere: string;
  color: string;
  stagiaireCount: number;
  presenceRate: number;
  absencesWeek: number;
  resourcesCount: number;
  sessionsWeek: number;
  nextSession?: string;
  stagiaires: ClassStagiaire[];
}

/** Comptes démo formateur (uid local ou Firebase) */
function isDemoFormateurId(formateurId?: string): boolean {
  if (!formateurId) return false;
  return (
    formateurId === 'form-001' ||
    formateurId.endsWith('-formateur-001') ||
    formateurId.includes('formateur')
  );
}

const CLASSES: FormateurClass[] = [
  {
    id: 'cls-digital-g1',
    code: 'Digital-groupe1',
    title: 'Développement Digital — Groupe 1',
    filiere: 'Pôle Digital',
    color: '#2BAABC',
    stagiaireCount: 19,
    presenceRate: 92,
    absencesWeek: 3,
    resourcesCount: 0,
    sessionsWeek: 5,
    nextSession: "Aujourd'hui — Séance présence",
    stagiaires: [
      { id: 'stag-001', name: 'Youssef El Amrani', email: 'youssef.elamrani@cmc.ma', presentRate: 94, absences: 2, lastPresence: 'présent' },
      { id: 'stag-002', name: 'Aya Aoulad Ahmidou', email: 'aya.aouladahmidou@icloud.com', presentRate: 91, absences: 1, lastPresence: 'présent' },
      { id: 'stag-005', name: 'Omar Benali', email: 'omar.benali@gmail.com', presentRate: 88, absences: 2, lastPresence: 'présent' },
    ],
  },
  {
    id: 'cls-dev101',
    code: 'DEV101',
    title: 'Développement Web — Fondamentaux',
    filiere: 'Digital / Dev',
    color: '#2BAABC',
    stagiaireCount: 24,
    presenceRate: 91,
    absencesWeek: 4,
    resourcesCount: 8,
    sessionsWeek: 5,
    nextSession: 'Demain 08h30 — Présentiel',
    stagiaires: [
      { id: 'stag-001', name: 'Youssef El Amrani', email: 'youssef.elamrani@cmc.ma', presentRate: 94, absences: 2, lastPresence: 'présent' },
      { id: 'stag-002', name: 'Sara Idrissi', email: 'sara.idrissi@cmc.ma', presentRate: 98, absences: 0, lastPresence: 'présent' },
      { id: 'stag-003', name: 'Omar Benjelloun', email: 'omar.benjelloun@cmc.ma', presentRate: 78, absences: 5, lastPresence: 'absent' },
      { id: 'stag-004', name: 'Nadia Alaoui', email: 'nadia.alaoui@cmc.ma', presentRate: 92, absences: 1, lastPresence: 'présent' },
      { id: 'stag-005', name: 'Hassan Cherkaoui', email: 'hassan.cherkaoui@cmc.ma', presentRate: 88, absences: 2, lastPresence: 'présent' },
      { id: 'stag-006', name: 'Lina Berrada', email: 'lina.berrada@cmc.ma', presentRate: 95, absences: 1, lastPresence: 'présent' },
    ],
  },
  {
    id: 'cls-dev202',
    code: 'DEV202',
    title: 'Développement Web — Avancé',
    filiere: 'Digital / Dev',
    color: '#1e8fa0',
    stagiaireCount: 22,
    presenceRate: 88,
    absencesWeek: 6,
    resourcesCount: 12,
    sessionsWeek: 4,
    nextSession: 'Jeu 11h10 — En ligne',
    stagiaires: [
      { id: 'stag-007', name: 'Mehdi Fassi', email: 'mehdi.fassi@cmc.ma', presentRate: 90, absences: 2, lastPresence: 'présent' },
      { id: 'stag-008', name: 'Imane Tazi', email: 'imane.tazi@cmc.ma', presentRate: 85, absences: 3, lastPresence: 'absent' },
      { id: 'stag-009', name: 'Rachid Ouazzani', email: 'rachid.ouazzani@cmc.ma', presentRate: 91, absences: 1, lastPresence: 'présent' },
      { id: 'stag-010', name: 'Kawtar El Fassi', email: 'kawtar.elfassi@cmc.ma', presentRate: 87, absences: 2, lastPresence: 'présent' },
    ],
  },
  {
    id: 'cls-id101',
    code: 'ID101',
    title: 'Infrastructure & Réseaux',
    filiere: 'Digital / Infra',
    color: '#177585',
    stagiaireCount: 20,
    presenceRate: 93,
    absencesWeek: 2,
    resourcesCount: 6,
    sessionsWeek: 3,
    nextSession: 'Ven 08h30 — Labo B03',
    stagiaires: [
      { id: 'stag-011', name: 'Amine Bensaid', email: 'amine.bensaid@cmc.ma', presentRate: 96, absences: 0, lastPresence: 'présent' },
      { id: 'stag-012', name: 'Salma Kettani', email: 'salma.kettani@cmc.ma', presentRate: 89, absences: 2, lastPresence: 'présent' },
      { id: 'stag-013', name: 'Tarik Elouazzani', email: 'tarik.elouazzani@cmc.ma', presentRate: 92, absences: 1, lastPresence: 'présent' },
    ],
  },
  {
    id: 'cls-gest201',
    code: 'GEST201',
    title: 'Gestion & Comptabilité',
    filiere: 'Gestion',
    color: '#6b7878',
    stagiaireCount: 28,
    presenceRate: 86,
    absencesWeek: 8,
    resourcesCount: 5,
    sessionsWeek: 4,
    nextSession: 'Lun 13h30 — Salle C01',
    stagiaires: [
      { id: 'stag-014', name: 'Fatima Zahra', email: 'fatima.zahra@cmc.ma', presentRate: 84, absences: 3, lastPresence: 'absent' },
      { id: 'stag-015', name: 'Yassine Amrani', email: 'yassine.amrani@cmc.ma', presentRate: 90, absences: 2, lastPresence: 'présent' },
      { id: 'stag-016', name: 'Houda Berrada', email: 'houda.berrada@cmc.ma', presentRate: 88, absences: 2, lastPresence: 'présent' },
    ],
  },
  {
    id: 'cls-ai301',
    code: 'AI301',
    title: 'Intelligence Artificielle',
    filiere: 'Digital / IA',
    color: '#6dd4de',
    stagiaireCount: 18,
    presenceRate: 95,
    absencesWeek: 1,
    resourcesCount: 15,
    sessionsWeek: 3,
    nextSession: 'Mer 16h10 — Labo IA',
    stagiaires: [
      { id: 'stag-017', name: 'Ayoub Idrissi', email: 'ayoub.idrissi@cmc.ma', presentRate: 97, absences: 0, lastPresence: 'présent' },
      { id: 'stag-018', name: 'Meryem Alaoui', email: 'meryem.alaoui@cmc.ma', presentRate: 93, absences: 1, lastPresence: 'présent' },
    ],
  },
  {
    id: 'cls-peche101',
    code: 'PECHE101',
    title: 'Techniques de pêche',
    filiere: 'Pêche',
    color: '#124e59',
    stagiaireCount: 16,
    presenceRate: 90,
    absencesWeek: 3,
    resourcesCount: 4,
    sessionsWeek: 2,
    stagiaires: [
      { id: 'stag-019', name: 'Khalid Benani', email: 'khalid.benani@cmc.ma', presentRate: 91, absences: 1, lastPresence: 'présent' },
      { id: 'stag-020', name: 'Zineb Tazi', email: 'zineb.tazi@cmc.ma', presentRate: 89, absences: 2, lastPresence: 'présent' },
    ],
  },
];

export function getFormateurClasses(formateurId?: string): FormateurClass[] {
  if (formateurId && !isDemoFormateurId(formateurId)) {
    return [];
  }
  return CLASSES;
}

export function getFormateurClassById(id: string, formateurId?: string): FormateurClass | undefined {
  return getFormateurClasses(formateurId).find((c) => c.id === id);
}

export function getFormateurGeneralStats(formateurId?: string) {
  const classes = getFormateurClasses(formateurId);
  if (classes.length === 0) {
    return {
      classCount: 0,
      totalStagiaires: 0,
      avgPresence: 0,
      totalAbsences: 0,
      totalResources: 0,
    };
  }
  const totalStagiaires = classes.reduce((s, c) => s + c.stagiaireCount, 0);
  const avgPresence = Math.round(
    classes.reduce((s, c) => s + c.presenceRate, 0) / classes.length
  );
  const totalAbsences = classes.reduce((s, c) => s + c.absencesWeek, 0);
  const totalResources = classes.reduce((s, c) => s + c.resourcesCount, 0);
  return {
    classCount: classes.length,
    totalStagiaires,
    avgPresence,
    totalAbsences,
    totalResources,
  };
}
