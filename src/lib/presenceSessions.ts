import type { Session } from '@/types';
import { getFormateurClasses, getFormateurClassById } from './formateurClasses';
import { COLLECTIONS } from './constants';
import { getDemoCollection } from './demoData';

const now = new Date();

function buildSession(
  id: string,
  classId: string,
  groupeName: string,
  moduleName: string,
  dayOffset: number,
  hour: number,
  type: Session['type'],
  salle: string
): Session {
  const d = new Date(now);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, 0, 0, 0);
  return {
    id,
    moduleId: `mod-${id}`,
    moduleName,
    formateurId: 'form-001',
    formateurName: 'Karim Bennani',
    groupeId: classId,
    groupeName,
    salle,
    dateTime: d,
    duration: 2,
    type,
    poleId: 'pole-digital',
  };
}

/** Séances démo avec nom de groupe (DEV101, etc.) pour la page présence */
export function getPresenceSessions(): Session[] {
  const firestoreSessions = getDemoCollection<Session>(COLLECTIONS.sessions);
  const withGroup = firestoreSessions.map((s) => ({
    ...s,
    groupeName: s.groupeName ?? 'DEV101',
  }));

  const extra: Session[] = [
    buildSession('ps-dev101-1', 'cls-dev101', 'DEV101', 'Développement Web', 0, 9, 'présentiel', 'Salle A12'),
    buildSession('ps-dev101-2', 'cls-dev101', 'DEV101', 'TP React', 1, 11, 'présentiel', 'Lab B03'),
    buildSession('ps-dev202-1', 'cls-dev202', 'DEV202', 'Front-end avancé', 0, 14, 'online', 'À distance'),
    buildSession('ps-dev202-2', 'cls-dev202', 'DEV202', 'API REST', 2, 9, 'présentiel', 'Salle C01'),
    buildSession('ps-id101-1', 'cls-id101', 'ID101', 'Réseaux & infra', 0, 8, 'présentiel', 'Labo réseau'),
    buildSession('ps-id101-2', 'cls-id101', 'ID101', 'Sécurité réseau', 3, 13, 'présentiel', 'Salle D02'),
    buildSession('ps-gest201-1', 'cls-gest201', 'GEST201', 'Comptabilité', 1, 8, 'présentiel', 'Salle E01'),
    buildSession('ps-gest201-2', 'cls-gest201', 'GEST201', 'Gestion projet', 4, 15, 'online', 'À distance'),
    buildSession('ps-ai301-1', 'cls-ai301', 'AI301', 'Machine Learning', 2, 16, 'présentiel', 'Labo IA'),
    buildSession('ps-peche101-1', 'cls-peche101', 'PECHE101', 'Techniques de pêche', 0, 10, 'présentiel', 'Atelier 1'),
  ];

  const byId = new Map<string, Session>();
  [...withGroup, ...extra].forEach((s) => byId.set(s.id, s));
  return Array.from(byId.values()).sort(
    (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
  );
}

export function getFormateurPresenceSessions(formateurId?: string): Session[] {
  const all = getPresenceSessions();
  if (!formateurId) return all;
  const classes = getFormateurClasses(formateurId);
  if (classes.length === 0) return all;
  const ids = new Set(classes.map((c) => c.id));
  const codes = new Set(classes.map((c) => c.code.toLowerCase()));
  const filtered = all.filter(
    (s) =>
      ids.has(s.groupeId) ||
      codes.has((s.groupeName ?? '').toLowerCase())
  );
  return filtered.length > 0 ? filtered : all;
}

export function getStagiairesForSession(session: Session, formateurId?: string) {
  const cls =
    getFormateurClassById(session.groupeId, formateurId) ??
    getFormateurClasses(formateurId).find(
      (c) => c.code.toLowerCase() === (session.groupeName ?? '').toLowerCase()
    );

  if (cls) {
    return cls.stagiaires.map((s) => ({
      id: s.id,
      name: s.name,
      present: false,
      note: '',
    }));
  }

  return getDemoCollection<{ id: string; name: string }>('stagiaires').map((s) => ({
    id: s.id,
    name: s.name,
    present: false,
    note: '',
  }));
}

export function formatSessionLabel(session: Session): string {
  const date = new Date(session.dateTime).toLocaleString('fr-FR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${session.groupeName ?? session.groupeId} · ${session.moduleName} · ${date}`;
}
