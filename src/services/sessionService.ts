import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { db, isDemoMode } from '@/lib/firebase';
import { COLLECTIONS, DEFAULT_CLASSE_GROUPE } from '@/lib/constants';
import { getDemoCollection } from '@/lib/demoData';
import {
  findFakeTodaySessionById,
  getFormateurFakeTodaySessions,
  isFormateurDemoAccount,
} from '@/lib/formateurDashboardFakeData';
import {
  buildTodaySessionsFromEdt,
  findEdtSessionById,
  resolveEdtNameForFormateur,
} from '@/lib/edtSessions';
import type { Session } from '@/types';

const GROUPE_ALIASES: Record<string, string> = {
  'grp-fil-digital-dev-1': DEFAULT_CLASSE_GROUPE,
  'grp-digital-1': DEFAULT_CLASSE_GROUPE,
  'grp-fil-digital-dev-2': DEFAULT_CLASSE_GROUPE,
  'grp-fil-digital-dev-3': DEFAULT_CLASSE_GROUPE,
};

/** Groupe Firestore / Excel utilisé pour charger les élèves */
export function resolveGroupeForSession(session: Session | null | undefined): string {
  if (!session?.groupeId) return DEFAULT_CLASSE_GROUPE;
  return GROUPE_ALIASES[session.groupeId] ?? session.groupeId ?? DEFAULT_CLASSE_GROUPE;
}

function toDate(val: unknown): Date {
  if (val instanceof Date) return val;
  if (val && typeof val === 'object' && 'toDate' in val) {
    return (val as { toDate: () => Date }).toDate();
  }
  return new Date(val as string);
}

function mapSession(id: string, data: Record<string, unknown>): Session {
  return {
    id,
    moduleId: String(data.moduleId ?? ''),
    moduleName: data.moduleName as string | undefined,
    formateurId: String(data.formateurId ?? ''),
    formateurName: data.formateurName as string | undefined,
    groupeId: String(data.groupeId ?? ''),
    salle: String(data.salle ?? ''),
    dateTime: toDate(data.dateTime),
    duration: Number(data.duration ?? 2),
    type: (data.type as Session['type']) ?? 'présentiel',
    poleId: String(data.poleId ?? ''),
  };
}

const FORMATEUR_UID_ALIASES: Record<string, string> = {
  'karim.bennani@cmc.ma': 'form-001',
  'samira.bennis@cmc.ma': 'form-004',
};

function mergeSessionsById(primary: Session[], extra: Session[]): Session[] {
  const ids = new Set(primary.map((s) => s.id));
  const merged = [...primary];
  for (const s of extra) {
    if (!ids.has(s.id)) merged.push(s);
  }
  return merged.sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());
}

export async function fetchSessionById(sessionId: string): Promise<Session | null> {
  if (isDemoMode) {
    const sessions = getDemoCollection<Session>(COLLECTIONS.sessions);
    return (
      sessions.find((s) => s.id === sessionId) ??
      findEdtSessionById(sessionId) ??
      findFakeTodaySessionById(sessionId)
    );
  }
  const snap = await getDoc(doc(db, COLLECTIONS.sessions, sessionId));
  if (snap.exists()) {
    return mapSession(snap.id, snap.data() as Record<string, unknown>);
  }
  return findEdtSessionById(sessionId);
}

export async function fetchTodaySessionsForFormateur(
  uid: string,
  email?: string,
  displayName?: string
): Promise<Session[]> {
  let sessions: Session[];

  if (isDemoMode) {
    sessions = getDemoCollection<Session>(COLLECTIONS.sessions);
  } else {
    const snap = await getDocs(collection(db, COLLECTIONS.sessions));
    sessions = snap.docs.map((d) => mapSession(d.id, d.data() as Record<string, unknown>));
  }

  const today = new Date().toDateString();
  const aliasId = email ? FORMATEUR_UID_ALIASES[email.toLowerCase()] : undefined;

  const matchUid = aliasId ?? uid;
  const fromStore = sessions
    .filter((s) => new Date(s.dateTime).toDateString() === today)
    .filter((s) => s.formateurId === uid || s.formateurId === aliasId);

  const edtToday = resolveEdtNameForFormateur(matchUid, email)
    ? buildTodaySessionsFromEdt(matchUid, email)
    : [];

  const merged = mergeSessionsById(fromStore, edtToday);
  if (merged.length > 0) return merged;

  if (isFormateurDemoAccount(matchUid, email)) {
    return getFormateurFakeTodaySessions(matchUid, displayName ?? 'Karim Bennani');
  }

  return merged;
}
