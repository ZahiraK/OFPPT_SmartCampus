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

import { DEMO_GROUP_STAGIAIRES } from '@/lib/demoStagiaires';
import { isFormateurDemoAccount } from '@/lib/formateurIdentity';
import { getStagiaireClassId } from '@/lib/classResources';
import {
  DIGITAL_FILIERES,
  getGroupeById,
} from '@/lib/edtCatalog';
import { getAssignmentsForFormateur } from '@/lib/chefPoleAssignments';

const FILIERE_COLORS: Record<string, string> = {
  DEV: '#2BAABC',
  ID: '#8b5cf6',
  DD: '#f59e0b',
};

export const CLASS_STAGIAIRE_EMAIL: Record<string, string> = {
  'stag-001': 'amina.benjelloun@cmc.ma',
  'stag-002': 'aya.aouladahmidou@icloud.com',
  'stag-003': 'zahira.ktaib@gmail.com',
  'stag-004': 'aya.elouhabi@gmail.com',
  'stag-005': 'imane.tazi@cmc.ma',
  'stag-006': 'rachid.ouazzani@cmc.ma',
};

export function getClassStagiaireEmail(stagiaireId: string): string {
  return CLASS_STAGIAIRE_EMAIL[stagiaireId] ?? `${stagiaireId}@cmc.ma`;
}

const CLASSES: FormateurClass[] = [
  {
    id: 'cls-digital-g1',
    code: 'Digital-groupe1',
    title: 'Développement Digital — Groupe 1',
    filiere: 'Pôle Digital',
    color: '#2BAABC',
    stagiaireCount: DEMO_GROUP_STAGIAIRES.length,
    presenceRate: 92,
    absencesWeek: 3,
    resourcesCount: 4,
    sessionsWeek: 5,
    nextSession: "Aujourd'hui — Séance présence",
    stagiaires: DEMO_GROUP_STAGIAIRES.map((s, i) => ({
      id: s.id,
      name: s.name,
      email: getClassStagiaireEmail(s.id),
      presentRate: [96, 91, 98, 94, 82, 93][i] ?? 90,
      absences: s.absences ?? 0,
      lastPresence: i === 4 ? 'absent' : 'présent',
    })),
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
    stagiaires: DEMO_GROUP_STAGIAIRES.map((s, i) => ({
      id: s.id,
      name: s.name,
      email: getClassStagiaireEmail(s.id),
      presentRate: [96, 91, 98, 94, 82, 93][i] ?? 90,
      absences: s.absences ?? 0,
      lastPresence: i === 4 ? 'absent' : 'présent',
    })),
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

function buildClassFromGroupe(groupeId: string): FormateurClass | undefined {
  const storageId = getStagiaireClassId(groupeId);
  const fromDemo = CLASSES.find((c) => c.id === storageId || c.id === groupeId);
  const g = getGroupeById(groupeId);
  if (!g) {
    if (fromDemo) return fromDemo;
    if (groupeId === 'grp-digital-1') {
      return (
        fromDemo ??
        CLASSES.find((c) => c.id === 'cls-digital-g1') ?? {
          id: storageId,
          code: 'Digital-groupe1',
          title: 'Groupe Digital 1',
          filiere: 'Pôle Digital',
          color: '#2BAABC',
          stagiaireCount: DEMO_GROUP_STAGIAIRES.length,
          presenceRate: 92,
          absencesWeek: 3,
          resourcesCount: 4,
          sessionsWeek: 5,
          stagiaires: DEMO_GROUP_STAGIAIRES.map((s, i) => ({
            id: s.id,
            name: s.name,
            email: getClassStagiaireEmail(s.id),
            presentRate: [96, 91, 98, 94, 82, 93][i] ?? 90,
            absences: s.absences ?? 0,
            lastPresence: (i === 4 ? 'absent' : 'présent') as ClassStagiaire['lastPresence'],
          })),
        }
      );
    }
    return undefined;
  }
  const filiere = DIGITAL_FILIERES.find((f) => f.code === g.filiereCode);
  const isDigital1 =
    groupeId === 'grp-digital-1' || g.code.toUpperCase().includes('DIGITAL');
  const demoStagiaires = isDigital1
    ? DEMO_GROUP_STAGIAIRES.map((s, i) => ({
        id: s.id,
        name: s.name,
        email: getClassStagiaireEmail(s.id),
        presentRate: [96, 91, 98, 94, 82, 93][i] ?? 90,
        absences: s.absences ?? 0,
        lastPresence: (i === 4 ? 'absent' : 'présent') as ClassStagiaire['lastPresence'],
      }))
    : [];
  return {
    id: storageId,
    code: g.code,
    title: g.name,
    filiere: filiere?.label ?? g.filiereCode,
    color: FILIERE_COLORS[g.filiereCode] ?? '#2BAABC',
    stagiaireCount: demoStagiaires.length,
    presenceRate: demoStagiaires.length ? 92 : 0,
    absencesWeek: demoStagiaires.length ? 3 : 0,
    resourcesCount: demoStagiaires.length ? 4 : 0,
    sessionsWeek: demoStagiaires.length ? 5 : 0,
    nextSession: demoStagiaires.length ? "Aujourd'hui — Séance présence" : undefined,
    stagiaires: demoStagiaires,
  };
}

/** Liste groupes sur Upload cours — démo : catalogue complet (maquettes). */
export function getClassesForUploadPage(formateurId?: string, email?: string): FormateurClass[] {
  if (isFormateurDemoAccount(formateurId, email)) return [...CLASSES];
  return getFormateurClasses(formateurId, email);
}

/** Classes du formateur : affectations chef de pôle, sinon catalogue démo */
export function getFormateurClasses(formateurId?: string, email?: string): FormateurClass[] {
  if (formateurId) {
    const assignments = getAssignmentsForFormateur(formateurId, email);
    if (assignments.length > 0) {
      return assignments
        .map((a) => buildClassFromGroupe(a.groupeId))
        .filter((c): c is FormateurClass => c !== undefined);
    }
    if (!isFormateurDemoAccount(formateurId, email)) return [];
  }
  return CLASSES;
}

export function getFormateurClassById(
  id: string,
  formateurId?: string,
  email?: string
): FormateurClass | undefined {
  const storageId = getStagiaireClassId(id);
  if (formateurId) {
    const hit = getFormateurClasses(formateurId, email).find(
      (c) => c.id === id || c.id === storageId
    );
    if (hit) return hit;
  }
  const fromGroupe = buildClassFromGroupe(id);
  if (fromGroupe) return fromGroupe;
  return CLASSES.find((c) => c.id === id);
}

export function getFormateurGeneralStats(formateurId?: string, email?: string) {
  const classes = getFormateurClasses(formateurId, email);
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
