import { collection, doc, getDocs, updateDoc } from 'firebase/firestore';
import { db, isDemoMode } from '@/lib/firebase';
import { COLLECTIONS, DEFAULT_CLASSE_GROUPE } from '@/lib/constants';
import { getWeekKey } from '@/lib/weekUtils';
import { studentDisplayName } from '@/lib/faceMatch';
import { fetchStudentsByGroupe } from '@/services/attendanceService';
import { resolveGroupeForSession, fetchSessionById } from '@/services/sessionService';
import type { Justification, JustificationStatus } from '@/types/notifications';
import type {
  AttendanceHistoryRow,
  JustificationState,
  SessionAttendanceGroup,
  StudentAbsenceSummary,
} from '@/types/attendanceHistory';
import type { Session } from '@/types';

const DEMO_PRESENCES = 'cmc-presences-demo';
const DEMO_JUST = 'cmc-justifications';

function loadDemoPresences(): Record<string, unknown>[] {
  try {
    const raw = localStorage.getItem(DEMO_PRESENCES);
    if (raw) return JSON.parse(raw) as Record<string, unknown>[];
  } catch {
    /* ignore */
  }
  return [];
}

function loadDemoJustifications(): Justification[] {
  try {
    const raw = localStorage.getItem(DEMO_JUST);
    if (raw) return JSON.parse(raw) as Justification[];
  } catch {
    /* ignore */
  }
  return [];
}

function justificationState(
  status: 'présent' | 'absent',
  stored?: string,
  just?: Justification
): JustificationState {
  if (status === 'présent') return 'n/a';
  if (stored && stored !== 'none') return stored as JustificationState;
  if (!just) return 'none';
  if (just.status === 'pending') return 'pending';
  if (just.status === 'approved') return 'approved';
  return 'rejected';
}

function toDate(val: unknown): Date {
  if (val instanceof Date) return val;
  if (val && typeof val === 'object' && 'toDate' in val) {
    return (val as { toDate: () => Date }).toDate();
  }
  return new Date(val as string);
}

async function buildJustificationByPresenceId(): Promise<Map<string, Justification>> {
  const map = new Map<string, Justification>();

  if (isDemoMode) {
    for (const j of loadDemoJustifications()) {
      map.set(j.presenceId, j);
    }
    return map;
  }

  const snap = await getDocs(collection(db, COLLECTIONS.justifications));
  for (const d of snap.docs) {
    const j = { id: d.id, ...d.data() } as Justification;
    map.set(j.presenceId, { ...j, createdAt: toDate(j.createdAt) });
  }
  return map;
}

async function mapRawPresence(
  id: string,
  data: Record<string, unknown>,
  justMap: Map<string, Justification>,
  sessionCache: Map<string, Session | null>
): Promise<AttendanceHistoryRow | null> {
  const stagiaireId = String(data.stagiaireId ?? '');
  if (!stagiaireId) return null;

  const sessionId = String(data.sessionId ?? '');
  let session = sessionCache.get(sessionId);
  if (session === undefined) {
    session = sessionId ? await fetchSessionById(sessionId) : null;
    sessionCache.set(sessionId, session);
  }

  const ts = toDate(data.timestamp ?? data.confirmedAt ?? Date.now());
  const sessionDate = data.sessionDate ? toDate(data.sessionDate) : session ? toDate(session.dateTime) : ts;
  const weekKey = String(data.weekKey ?? getWeekKey(sessionDate));
  const groupe = String(
    data.groupe ?? (session ? resolveGroupeForSession(session) : DEFAULT_CLASSE_GROUPE)
  );
  const status = (data.status as 'présent' | 'absent') ?? 'absent';
  const presenceId = String(data.presenceId ?? id);
  const just = justMap.get(presenceId);

  return {
    presenceId,
    stagiaireId,
    stagiaireName: String(data.stagiaireName ?? just?.stagiaireName ?? stagiaireId),
    sessionId,
    moduleName: String(data.moduleName ?? session?.moduleName ?? 'Séance'),
    sessionDate,
    weekKey,
    groupe,
    poleId: String(data.poleId ?? session?.poleId ?? ''),
    status,
    method: String(data.method ?? 'manual'),
    justificationStatus: justificationState(
      status,
      data.justificationStatus as string | undefined,
      just
    ),
    confirmedAt: toDate(data.confirmedAt ?? data.timestamp ?? Date.now()),
  };
}

export async function fetchAttendanceHistory(filters: {
  weekKey?: string;
  groupe?: string;
}): Promise<AttendanceHistoryRow[]> {
  const groupe = filters.groupe ?? DEFAULT_CLASSE_GROUPE;
  const justMap = await buildJustificationByPresenceId();
  const sessionCache = new Map<string, Session | null>();
  const rows: AttendanceHistoryRow[] = [];

  if (isDemoMode) {
    for (const p of loadDemoPresences()) {
      const row = await mapRawPresence(
        String(p.id ?? p.presenceId),
        p as Record<string, unknown>,
        justMap,
        sessionCache
      );
      if (row) rows.push(row);
    }
  } else {
    const snap = await getDocs(collection(db, COLLECTIONS.presences));
    for (const d of snap.docs) {
      const row = await mapRawPresence(d.id, d.data() as Record<string, unknown>, justMap, sessionCache);
      if (row) rows.push(row);
    }
  }

  return rows
    .filter((r) => r.groupe === groupe || groupe === 'all')
    .filter((r) => !filters.weekKey || r.weekKey === filters.weekKey)
    .sort((a, b) => b.sessionDate.getTime() - a.sessionDate.getTime());
}

export function groupBySession(rows: AttendanceHistoryRow[]): SessionAttendanceGroup[] {
  const map = new Map<string, SessionAttendanceGroup>();

  for (const r of rows) {
    let g = map.get(r.sessionId);
    if (!g) {
      g = {
        sessionId: r.sessionId,
        moduleName: r.moduleName,
        sessionDate: r.sessionDate,
        weekKey: r.weekKey,
        groupe: r.groupe,
        rows: [],
        presentCount: 0,
        absentCount: 0,
      };
      map.set(r.sessionId, g);
    }
    g.rows.push(r);
    if (r.status === 'présent') g.presentCount++;
    else g.absentCount++;
  }

  return [...map.values()].sort((a, b) => b.sessionDate.getTime() - a.sessionDate.getTime());
}

export async function fetchStudentAbsenceSummaries(
  weekKey: string,
  groupe: string = DEFAULT_CLASSE_GROUPE
): Promise<StudentAbsenceSummary[]> {
  const students = await fetchStudentsByGroupe(groupe);
  const weekRows = await fetchAttendanceHistory({ weekKey, groupe });
  const absentWeek = weekRows.filter((r) => r.status === 'absent');

  return students.map((s) => {
    const mine = absentWeek.filter((r) => r.stagiaireId === s.id);
    return {
      stagiaireId: s.id,
      name: studentDisplayName(s) || s.id,
      groupe: s.groupe ?? groupe,
      totalAbsences: s.totalAbsences ?? 0,
      absencesNonJustifiees: s.absencesNonJustifiees ?? 0,
      weekAbsences: mine.length,
      weekJustified: mine.filter((r) => r.justificationStatus === 'approved').length,
      weekPending: mine.filter((r) => r.justificationStatus === 'pending').length,
    };
  }).sort((a, b) => b.absencesNonJustifiees - a.absencesNonJustifiees);
}

export async function updatePresenceJustificationStatus(
  presenceId: string,
  status: JustificationStatus
): Promise<void> {
  const state: JustificationState =
    status === 'pending' ? 'pending' : status === 'approved' ? 'approved' : 'rejected';

  if (isDemoMode) {
    const list = loadDemoPresences();
    const i = list.findIndex((p) => String(p.presenceId ?? p.id) === presenceId);
    if (i >= 0) {
      list[i] = { ...list[i], justificationStatus: state };
      localStorage.setItem(DEMO_PRESENCES, JSON.stringify(list));
    }
    return;
  }

  await updateDoc(doc(db, COLLECTIONS.presences, presenceId), {
    justificationStatus: state,
  });
}
