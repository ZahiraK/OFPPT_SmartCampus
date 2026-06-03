import {
  EDT_COLUMNS,
  getEdtBlocksForWeek,
  getBlockTimeRange,
  type EdtBlock,
} from '@/lib/edtTimetable';
import type { Session, SessionType } from '@/types';

/** Formateur app (id / email) → nom tel qu’affiché sur l’EDT OFPPT */
export const FORMATEUR_EDT_NAME: Record<string, string> = {
  'form-001': 'JIHAD JANJARY',
  'karim.bennani@cmc.ma': 'JIHAD JANJARY',
  'form-004': 'DRISS ECH-CHOUYAKH',
  'samira.bennis@cmc.ma': 'DRISS ECH-CHOUYAKH',
};

const FORMATEUR_DISPLAY: Record<string, { id: string; name: string }> = {
  'JIHAD JANJARY': { id: 'form-001', name: 'Karim Bennani' },
  'DRISS ECH-CHOUYAKH': { id: 'form-004', name: 'Samira Bennis' },
};

const DEFAULT_GROUPE_ID = 'grp-fil-digital-dev-1';
const POLE_ID = 'pole-digital';

function parseFirstTime(label: string): { hours: number; minutes: number } | null {
  const m = label.match(/(\d{1,2})h(\d{2})/);
  if (!m) return null;
  return { hours: Number(m[1]), minutes: Number(m[2]) };
}

function blockDurationHours(block: EdtBlock): number {
  const start = parseFirstTime(EDT_COLUMNS[block.startCol].label);
  const endCol = EDT_COLUMNS[block.endCol].label;
  const endPart = endCol.includes(' — ') ? endCol.split(' — ')[1]! : endCol;
  const end = parseFirstTime(endPart);
  if (!start || !end) return 2;
  const startMin = start.hours * 60 + start.minutes;
  const endMin = end.hours * 60 + end.minutes;
  const diff = Math.max(endMin - startMin, 60);
  return Math.round((diff / 60) * 10) / 10;
}

function sessionTypeFromSalle(salle: string): SessionType {
  const s = salle.toLowerCase();
  if (s.includes('distance') || s.includes('ligne')) return 'online';
  return 'présentiel';
}

function moduleIdFromName(name: string): string {
  return `mod-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}`;
}

/** Lundi de la semaine contenant `ref` */
export function getWeekMonday(ref: Date = new Date()): Date {
  const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function dateForEdtDay(weekMonday: Date, edtDayIndex: number): Date {
  const d = new Date(weekMonday);
  d.setDate(d.getDate() + edtDayIndex);
  return d;
}

function blockToSession(block: EdtBlock, sessionDate: Date): Session {
  const start = parseFirstTime(EDT_COLUMNS[block.startCol].label);
  const dt = new Date(sessionDate);
  if (start) dt.setHours(start.hours, start.minutes, 0, 0);

  const formateur = FORMATEUR_DISPLAY[block.formateur] ?? {
    id: 'form-unknown',
    name: block.formateur,
  };

  const ymd = `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}`;

  return {
    id: `edt-${block.id}-${ymd}`,
    moduleId: moduleIdFromName(block.module),
    moduleName: block.module,
    formateurId: formateur.id,
    formateurName: formateur.name,
    groupeId: DEFAULT_GROUPE_ID,
    salle: block.salle,
    dateTime: dt,
    duration: blockDurationHours(block),
    type: sessionTypeFromSalle(block.salle),
    poleId: POLE_ID,
  };
}

export function resolveEdtNameForFormateur(uid: string, email?: string): string | undefined {
  const byUid = FORMATEUR_EDT_NAME[uid];
  if (byUid) return byUid;
  if (email) return FORMATEUR_EDT_NAME[email.toLowerCase()];
  return undefined;
}

/** Séances d’une semaine pour un formateur (nom EDT exact) */
export function buildSessionsFromEdtForWeek(
  edtFormateurName: string,
  weekMonday: Date = getWeekMonday(),
  blocks: EdtBlock[] = getEdtBlocksForWeek()
): Session[] {
  const weekStart = getWeekMonday(weekMonday);
  return blocks
    .filter((b) => b.formateur.toUpperCase() === edtFormateurName.toUpperCase())
    .map((b) => blockToSession(b, dateForEdtDay(weekStart, b.day)))
    .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime());
}

/** Séances du jour pour un formateur app (uid + email optionnel) */
export function buildTodaySessionsFromEdt(uid: string, email?: string): Session[] {
  const edtName = resolveEdtNameForFormateur(uid, email);
  if (!edtName) return [];

  const today = new Date();
  const all = buildSessionsFromEdtForWeek(edtName, getWeekMonday(today));
  const todayKey = today.toDateString();
  return all.filter((s) => new Date(s.dateTime).toDateString() === todayKey);
}

/** Semaine courante + semaine suivante (tests / seed) */
export function buildEdtSessionsForFormateur(uid: string, email?: string): Session[] {
  const edtName = resolveEdtNameForFormateur(uid, email);
  if (!edtName) return [];

  const mon = getWeekMonday();
  const thisWeek = buildSessionsFromEdtForWeek(edtName, mon);
  const nextMon = new Date(mon);
  nextMon.setDate(nextMon.getDate() + 7);
  const nextWeek = buildSessionsFromEdtForWeek(edtName, nextMon);
  return [...thisWeek, ...nextWeek];
}

/** Libellé horaire EDT pour affichage */
export function formatSessionEdtSlot(session: Session): string {
  const block = getEdtBlocksForWeek().find((b) => session.id.startsWith(`edt-${b.id}-`));
  if (block) return getBlockTimeRange(block);
  return new Date(session.dateTime).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Retrouve une séance EDT par id (non stockée en Firestore) */
export function findEdtSessionById(sessionId: string): Session | null {
  const edtNames = [...new Set(Object.values(FORMATEUR_EDT_NAME))];
  const mon = getWeekMonday();
  for (const name of edtNames) {
    for (const dayOffset of [0, 7]) {
      const weekStart = new Date(mon);
      weekStart.setDate(weekStart.getDate() + dayOffset);
      for (const s of buildSessionsFromEdtForWeek(name, weekStart)) {
        if (s.id === sessionId) return s;
      }
    }
  }
  return null;
}

export { DEFAULT_GROUPE_ID };
