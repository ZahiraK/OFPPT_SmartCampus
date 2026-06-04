import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ScanFace, Info, ArrowLeft, ListChecks } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { CameraScanner } from '@/components/presence/CameraScanner';
import { PresenceChecklist, type PresenceChecklistRow } from '@/components/shared/PresenceChecklist';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { sessionLabel } from '@/lib/sessionUtils';
import { studentDisplayName } from '@/lib/faceMatch';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { fetchStudentsByGroupe, saveSessionAttendance } from '@/services/attendanceService';
import { confirmSessionAttendance } from '@/services/absenceWorkflowService';
import {
  fetchSessionById,
  resolveGroupeForSession,
  fetchTodaySessionsForFormateur,
} from '@/services/sessionService';
import { useAuthStore } from '@/store/authStore';
import type { Session } from '@/types';
import type { Student, FaceMatchResult } from '@/types/attendance';

interface StagRow extends PresenceChecklistRow {
  detectedAt?: Date;
  photoURL?: string;
  confidence?: number;
}

function studentsToRows(students: Student[]): StagRow[] {
  return students.map((s) => ({
    id: s.id,
    name: studentDisplayName(s) || s.id,
    present: false,
    note: '',
    photoURL: s.photoURL,
  }));
}

function findRowIndex(rows: StagRow[], match: FaceMatchResult): number {
  const byId = rows.findIndex((r) => r.id === match.studentId);
  if (byId !== -1) return byId;
  const target = match.name.toLowerCase().trim();
  return rows.findIndex((r) => r.name.toLowerCase().trim() === target);
}

type PresenceMode = 'presentiel' | 'enligne';

function modeFromParam(value: string | null): PresenceMode | null {
  if (value === 'presentiel' || value === 'enligne') return value;
  return null;
}

function defaultModeForSession(session: Session): PresenceMode {
  return session.type === 'online' ? 'enligne' : 'presentiel';
}

function SessionPresencePicker({
  session,
  onOpen,
}: {
  session: Session;
  onOpen: (mode: PresenceMode) => void;
}) {
  const suggested = defaultModeForSession(session);
  return (
    <div className="p-3 rounded-lg border border-neutral-200 bg-white">
      <p className="font-medium text-neutral-800">{sessionLabel(session)}</p>
      <p className="text-xs text-neutral-500 mt-0.5 mb-3">
        {session.groupeName ?? session.groupeId} · {session.salle}
        {session.type ? ` · ${session.type}` : ''}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          className="gap-1.5"
          variant={suggested === 'presentiel' ? 'primary' : 'secondary'}
          onClick={() => onOpen('presentiel')}
        >
          <ScanFace size={16} />
          {t.presence.presentiel}
        </Button>
        <Button
          type="button"
          size="sm"
          className="gap-1.5"
          variant={suggested === 'enligne' ? 'primary' : 'secondary'}
          onClick={() => onOpen('enligne')}
        >
          <ListChecks size={16} />
          {t.presence.enLigne}
        </Button>
      </div>
    </div>
  );
}

export function PresenceSessionPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const [mode, setMode] = useState<PresenceMode>(
    () => modeFromParam(searchParams.get('mode')) ?? 'presentiel'
  );
  const [rows, setRows] = useState<StagRow[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [search, setSearch] = useState('');
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [todaySessions, setTodaySessions] = useState<Session[]>([]);
  const { data: allSessions } = useCollection<Session>(COLLECTIONS.sessions);

  const sessionId = searchParams.get('sessionId') ?? '';

  const goBackToSessions = useCallback(() => {
    setActiveSession(null);
    setStudents([]);
    setRows([]);
    setSearch('');
    setSearchParams({});
  }, [setSearchParams]);

  const openSession = useCallback(
    (id: string, presenceMode: PresenceMode) => {
      setMode(presenceMode);
      setSearchParams({ sessionId: id, mode: presenceMode });
    },
    [setSearchParams]
  );

  useEffect(() => {
    const m = modeFromParam(searchParams.get('mode'));
    if (m) setMode(m);
  }, [searchParams]);

  useEffect(() => {
    (async () => {
      if (!user) return;
      const today = await fetchTodaySessionsForFormateur(user.uid, user.email);
      setTodaySessions(today);
    })();
  }, [user]);

  useEffect(() => {
    (async () => {
      if (!sessionId) {
        setActiveSession(null);
        setStudents([]);
        setRows([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      const session =
        (await fetchSessionById(sessionId)) ??
        allSessions.find((s) => s.id === sessionId) ??
        todaySessions.find((s) => s.id === sessionId) ??
        null;

      if (!session) {
        setLoading(false);
        return;
      }

      setActiveSession(session);
      if (!modeFromParam(searchParams.get('mode'))) {
        const defaultM = defaultModeForSession(session);
        setMode(defaultM);
        setSearchParams({ sessionId: session.id, mode: defaultM }, { replace: true });
      }
      const groupe = resolveGroupeForSession(session);
      const list = await fetchStudentsByGroupe(groupe);
      setStudents(list);
      setRows(studentsToRows(list));
      setLoading(false);
    })();
  }, [sessionId, allSessions, todaySessions, setSearchParams]);

  const markPresentFromScan = useCallback(
    (match: FaceMatchResult) => {
      if (!sessionId) return;
      setRows((prev) => {
        const idx = findRowIndex(prev, match);
        if (idx === -1) return prev;
        const row = prev[idx]!;
        if (row.present) return prev;
        const studentId = row.id;
        window.setTimeout(() => {
          toast.success(`${match.name} — ${t.presence.markedPresent} ✓`, { id: `scan-${studentId}` });
          saveSessionAttendance(sessionId, studentId, 'present', match.confidence, 'camera').catch(
            () => {}
          );
        }, 0);
        const next = [...prev];
        next[idx] = { ...row, present: true, detectedAt: new Date(), confidence: match.confidence };
        return next;
      });
    },
    [sessionId]
  );

  const presentCount = rows.filter((r) => r.present).length;

  const confirm = async () => {
    if (!sessionId || !activeSession) {
      toast.error('Sélectionnez une séance');
      return;
    }
    setConfirming(true);
    try {
      const result = await confirmSessionAttendance(
        sessionId,
        rows.map((r) => ({ studentId: r.id, name: r.name, present: r.present })),
        mode === 'presentiel' ? 'facial' : 'manual'
      );
      toast.success(
        `Séance enregistrée — ${result.present} présents, ${result.absent} absents (notifications envoyées)`
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur enregistrement');
    } finally {
      setConfirming(false);
    }
  };

  if (!sessionId) {
    return (
      <div>
        <h1 className="text-xl font-bold text-neutral-800 mb-4">Séance de présence</h1>
        <Card className="mb-4">
          <p className="text-sm text-neutral-600 mb-4">
            Choisissez une séance, puis le mode : <strong>présentiel</strong> (scan facial) ou{' '}
            <strong>en ligne</strong> (cases à cocher).
          </p>
          <div className="space-y-3">
            {todaySessions.length === 0 ? (
              <p className="text-sm text-neutral-500">Aucune séance prévue aujourd&apos;hui.</p>
            ) : (
              todaySessions.map((s) => (
                <SessionPresencePicker
                  key={s.id}
                  session={s}
                  onOpen={(presenceMode) => openSession(s.id, presenceMode)}
                />
              ))
            )}
          </div>
          <Link
            to="/formateur/dashboard"
            className="inline-flex items-center justify-center h-10 px-4 mt-4 text-sm font-medium rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50"
          >
            Retour tableau de bord
          </Link>
        </Card>
      </div>
    );
  }

  if (loading) {
    return <p className="text-sm text-neutral-500 p-4">Chargement séance et liste élèves…</p>;
  }

  if (!activeSession) {
    return (
      <div>
        <h1 className="text-xl font-bold text-neutral-800 mb-4">Séance de présence</h1>
        <Card className="mb-4">
          <p className="text-sm text-danger font-medium mb-2">Séance introuvable</p>
          <p className="text-sm text-neutral-600 mb-4">
            L&apos;identifiant <code className="text-xs bg-neutral-100 px-1 rounded">{sessionId}</code>{' '}
            n&apos;existe pas ou n&apos;est plus valide. Choisissez une séance du jour ci-dessous.
          </p>
          <div className="space-y-3">
            {todaySessions.map((s) => (
              <SessionPresencePicker
                key={s.id}
                session={s}
                onOpen={(presenceMode) => openSession(s.id, presenceMode)}
              />
            ))}
          </div>
          <Link
            to="/formateur/dashboard"
            className="inline-flex items-center justify-center h-10 px-4 mt-4 text-sm font-medium rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50"
          >
            Retour tableau de bord
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <button
          type="button"
          onClick={goBackToSessions}
          className="inline-flex items-center text-sm text-primary-500 font-medium hover:underline"
        >
          <ArrowLeft size={16} className="mr-1" />
          Séances
        </button>
        <h1 className="text-xl font-bold text-neutral-800">Séance de présence</h1>
      </div>

      <Card className="mb-4 !bg-neutral-50">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <p className="font-bold text-neutral-800">{activeSession.moduleName}</p>
          <Badge variant={mode === 'presentiel' ? 'info' : 'warning'}>
            {mode === 'presentiel' ? t.presence.presentiel : t.presence.enLigne}
          </Badge>
        </div>
        <p className="text-sm text-neutral-600">
          Classe : {resolveGroupeForSession(activeSession)} · {activeSession.salle} ·{' '}
          {new Date(activeSession.dateTime).toLocaleString('fr-FR')}
        </p>
      </Card>

      <select
        className="w-full max-w-md h-10 px-3 border border-neutral-200 rounded-lg mb-4 text-sm"
        value={sessionId}
        onChange={(e) =>
          setSearchParams({ sessionId: e.target.value, mode })
        }
      >
        {(todaySessions.length ? todaySessions : allSessions).map((s) => (
          <option key={s.id} value={s.id}>
            {sessionLabel(s)}
          </option>
        ))}
      </select>

      {mode === 'presentiel' ? (
        <>
          <Card className="mb-4 !bg-primary-50 border border-primary-100">
            <div className="flex gap-3">
              <Info className="text-primary-500 shrink-0" size={20} />
              <p className="text-sm text-neutral-700">
                Caméra pour <strong>{resolveGroupeForSession(activeSession)}</strong>. À la fin,
                cliquez <strong>Confirmer la séance</strong> : les absents reçoivent une notification
                et peuvent justifier dans l&apos;app.
              </p>
            </div>
          </Card>

          <div className="grid lg:grid-cols-2 gap-6 mb-6">
            <Card>
              <h3 className="font-bold text-neutral-800 mb-3 flex items-center gap-2">
                <ScanFace size={18} className="text-primary-400" />
                Caméra — {activeSession?.moduleName}
              </h3>
              <CameraScanner students={students} enabled onMatch={markPresentFromScan} />
            </Card>

            <Card>
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-bold text-neutral-800">Liste en direct</h3>
                <Badge variant="info">
                  {presentCount}/{rows.length}
                </Badge>
              </div>
              <div className="max-h-[360px] overflow-y-auto space-y-1">
                {rows.map((r) => (
                  <button
                    type="button"
                    key={r.id}
                    onClick={() => {
                      if (r.present) return;
                      setRows((prev) =>
                        prev.map((x) =>
                          x.id === r.id ? { ...x, present: true, detectedAt: new Date() } : x
                        )
                      );
                      saveSessionAttendance(sessionId, r.id, 'present', undefined, 'manuel').catch(
                        () => {}
                      );
                      toast.success(`${r.name} — présent ✓`);
                    }}
                    className={cn(
                      'w-full flex items-center justify-between py-2 px-2 rounded-lg border text-left',
                      r.present ? 'bg-green-50 border-green-100' : 'border-transparent hover:bg-neutral-50'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar name={r.name} size={32} src={r.photoURL} />
                      <p className="text-sm font-medium truncate">{r.name}</p>
                    </div>
                    <Badge variant={r.present ? 'success' : 'danger'}>
                      {r.present ? t.status.present : t.status.absent}
                    </Badge>
                  </button>
                ))}
              </div>
            </Card>
          </div>

          <PresenceChecklist
            title="Correction manuelle"
            rows={rows}
            onRowsChange={setRows}
            search={search}
            onSearchChange={setSearch}
          />
        </>
      ) : (
        <PresenceChecklist
          title="Cours en ligne"
          rows={rows}
          onRowsChange={setRows}
          search={search}
          onSearchChange={setSearch}
        />
      )}

      <Button className="mt-6" onClick={confirm} disabled={confirming}>
        {confirming ? 'Enregistrement…' : 'Confirmer la séance (présents + absents + notifications)'}
      </Button>
    </div>
  );
}
