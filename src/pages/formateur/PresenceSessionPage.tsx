import { useState, useEffect, useCallback } from 'react';
import { ScanFace, Info } from 'lucide-react';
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
import {
  DEFAULT_GROUPE,
  fetchStudentsByGroupe,
  saveSessionAttendance,
} from '@/services/attendanceService';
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

function normName(s: string): string {
  return s.toLowerCase().replace(/\s+/g, ' ').trim();
}

function findRowIndex(rows: StagRow[], match: FaceMatchResult): number {
  const byId = rows.findIndex((r) => r.id === match.studentId);
  if (byId !== -1) return byId;
  const target = normName(match.name);
  return rows.findIndex((r) => normName(r.name) === target);
}

export function PresenceSessionPage() {
  const [mode, setMode] = useState<'presentiel' | 'enligne'>('presentiel');
  const [rows, setRows] = useState<StagRow[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sessionId, setSessionId] = useState('sess-live');
  const { data: sessions } = useCollection<Session>(COLLECTIONS.sessions);

  useEffect(() => {
    if (sessions[0] && sessionId === 'sess-live') setSessionId(sessions[0].id);
  }, [sessions, sessionId]);

  useEffect(() => {
    (async () => {
      const list = await fetchStudentsByGroupe(DEFAULT_GROUPE);
      setStudents(list);
      setRows(studentsToRows(list));
      setLoading(false);
    })();
  }, []);

  const markPresentFromScan = useCallback(
    (match: FaceMatchResult) => {
      setRows((prev) => {
        const idx = findRowIndex(prev, match);
        if (idx === -1) return prev;

        const row = prev[idx]!;
        if (row.present) return prev;

        const studentId = row.id;
        window.setTimeout(() => {
          toast.success(`${match.name} — ${t.presence.markedPresent} ✓`, {
            id: `scan-${studentId}`,
          });
          saveSessionAttendance(sessionId, studentId, 'present', match.confidence, 'camera').catch(
            () => {}
          );
        }, 0);

        const next = [...prev];
        next[idx] = {
          ...row,
          present: true,
          detectedAt: new Date(),
          confidence: match.confidence,
        };
        return next;
      });
    },
    [sessionId]
  );

  const presentCount = rows.filter((r) => r.present).length;

  const confirm = () => {
    toast.success(`Séance enregistrée — ${presentCount}/${rows.length} présents`);
  };

  if (loading) {
    return <p className="text-sm text-neutral-500 p-4">Chargement liste élèves…</p>;
  }

  return (
    <div>
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Séance de présence</h1>

      <select
        className="w-full max-w-md h-10 px-3 border border-neutral-200 rounded-lg mb-4 text-sm"
        value={sessionId}
        onChange={(e) => setSessionId(e.target.value)}
      >
        {sessions.length === 0 ? (
          <option value="sess-live">Séance live</option>
        ) : (
          sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {sessionLabel(s)}
            </option>
          ))
        )}
      </select>

      <div className="flex gap-2 mb-4">
        {(['presentiel', 'enligne'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium',
              mode === m ? 'bg-primary-400 text-white' : 'bg-white border border-neutral-200'
            )}
          >
            {m === 'presentiel' ? t.presence.presentiel : t.presence.enLigne}
          </button>
        ))}
      </div>

      {mode === 'presentiel' ? (
        <>
          <Card className="mb-4 !bg-primary-50 border border-primary-100">
            <div className="flex gap-3">
              <Info className="text-primary-500 shrink-0" size={20} />
              <p className="text-sm text-neutral-700">
                <strong>Un stagiaire à la fois</strong> devant la caméra. Son visage est comparé à sa{' '}
                <strong>photo importée</strong> (Excel / Cloudinary) : rectangle + son nom, puis{' '}
                <strong>Présent</strong> sur son compte uniquement.
              </p>
            </div>
          </Card>

          <div className="grid lg:grid-cols-2 gap-6 mb-6">
            <Card>
              <h3 className="font-bold text-neutral-800 mb-3 flex items-center gap-2">
                <ScanFace size={18} className="text-primary-400" />
                Caméra — scan continu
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

      <Button className="mt-6" onClick={confirm}>
        Confirmer la séance
      </Button>
    </div>
  );
}
