import { useEffect, useMemo, useState } from 'react';
import { Calendar, Users, UserX, CheckCircle2, Clock, FileCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { StatCard } from '@/components/shared/StatCard';
import { DataTable } from '@/components/shared/DataTable';
import { DEFAULT_CLASSE_GROUPE } from '@/lib/constants';
import { getRecentWeekKeys, getWeekKey, formatWeekLabel } from '@/lib/weekUtils';
import {
  fetchAttendanceHistory,
  fetchStudentAbsenceSummaries,
  groupBySession,
} from '@/services/absenceHistoryService';
import type { AttendanceHistoryRow, StudentAbsenceSummary } from '@/types/attendanceHistory';
import { cn } from '@/lib/utils';

const GROUPE_OPTIONS = [
  { id: DEFAULT_CLASSE_GROUPE, label: 'Digital-groupe1 (pôle Digital)' },
];

function statusBadge(row: AttendanceHistoryRow) {
  if (row.status === 'présent') {
    return <Badge variant="success">Présent</Badge>;
  }
  switch (row.justificationStatus) {
    case 'approved':
      return <Badge variant="success">Absent — justifié</Badge>;
    case 'pending':
      return <Badge variant="warning">Absent — justificatif en attente</Badge>;
    case 'rejected':
      return <Badge variant="danger">Absent — justificatif refusé</Badge>;
    default:
      return <Badge variant="danger">Absent — non justifié</Badge>;
  }
}

export function GestionnaireAbsencesHistoryPage() {
  const weekOptions = useMemo(() => getRecentWeekKeys(16), []);
  const [weekKey, setWeekKey] = useState(getWeekKey());
  const [groupe, setGroupe] = useState(DEFAULT_CLASSE_GROUPE);
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<ReturnType<typeof groupBySession>>([]);
  const [summaries, setSummaries] = useState<StudentAbsenceSummary[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const rows = await fetchAttendanceHistory({ weekKey, groupe });
        setSessions(groupBySession(rows));
        setSummaries(await fetchStudentAbsenceSummaries(weekKey, groupe));
      } finally {
        setLoading(false);
      }
    })();
  }, [weekKey, groupe]);

  const weekAbsences = summaries.reduce((n, s) => n + s.weekAbsences, 0);
  const weekPending = summaries.reduce((n, s) => n + s.weekPending, 0);
  const weekJustified = summaries.reduce((n, s) => n + s.weekJustified, 0);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-neutral-800">Historique des absences</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Pôle Digital — par semaine, classe et séance. Les totaux semestre / année sont cumulés par
          stagiaire ; chaque semaine affiche uniquement les séances de cette période.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col text-xs text-neutral-500">
          Semaine
          <select
            className="mt-1 h-10 px-3 border border-neutral-200 rounded-lg text-sm min-w-[220px]"
            value={weekKey}
            onChange={(e) => setWeekKey(e.target.value)}
          >
            {weekOptions.map((w) => (
              <option key={w} value={w}>
                {formatWeekLabel(w)}
                {w === getWeekKey() ? ' (courante)' : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-xs text-neutral-500">
          Classe
          <select
            className="mt-1 h-10 px-3 border border-neutral-200 rounded-lg text-sm min-w-[240px]"
            value={groupe}
            onChange={(e) => setGroupe(e.target.value)}
          >
            {GROUPE_OPTIONS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Calendar size={20} />}
          label="Séances cette semaine"
          value={String(sessions.length)}
        />
        <StatCard
          icon={<UserX size={20} />}
          label="Absences (semaine)"
          value={String(weekAbsences)}
          iconBg="bg-red-100 text-danger"
        />
        <StatCard
          icon={<Clock size={20} />}
          label="Justificatifs en attente"
          value={String(weekPending)}
          iconBg="bg-amber-100 text-warning"
        />
        <StatCard
          icon={<FileCheck size={20} />}
          label="Absences justifiées (semaine)"
          value={String(weekJustified)}
          iconBg="bg-green-100 text-success"
        />
      </div>

      <Card>
        <h2 className="font-bold text-neutral-800 mb-3 flex items-center gap-2">
          <Users size={18} />
          Par séance — {groupe}
        </h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-neutral-500">
            Aucune séance confirmée pour cette semaine. Le formateur doit cliquer « Confirmer la
            séance » après la caméra.
          </p>
        ) : (
          <div className="space-y-2">
            {sessions.map((s) => (
              <div key={s.sessionId} className="border border-neutral-100 rounded-lg overflow-hidden">
                <button
                  type="button"
                  className="w-full flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-neutral-50"
                  onClick={() =>
                    setExpanded(expanded === s.sessionId ? null : s.sessionId)
                  }
                >
                  <div>
                    <p className="font-medium text-neutral-800">{s.moduleName}</p>
                    <p className="text-xs text-neutral-500">
                      {s.sessionDate.toLocaleString('fr-FR')} · {s.presentCount} présents ·{' '}
                      {s.absentCount} absents
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="info">{s.weekKey}</Badge>
                    <Badge variant="success">{s.presentCount} P</Badge>
                    <Badge variant="danger">{s.absentCount} A</Badge>
                  </div>
                </button>
                {expanded === s.sessionId && (
                  <ul className="border-t border-neutral-100 divide-y divide-neutral-50">
                    {s.rows
                      .sort((a, b) => a.stagiaireName.localeCompare(b.stagiaireName))
                      .map((r) => (
                        <li
                          key={r.presenceId}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm"
                        >
                          <span className="font-medium">{r.stagiaireName}</span>
                          {statusBadge(r)}
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <h2 className="font-bold text-neutral-800 mb-3 flex items-center gap-2">
          <CheckCircle2 size={18} />
          Bilan par stagiaire — semaine + cumul semestre
        </h2>
        <DataTable<StudentAbsenceSummary & { id: string }>
          columns={[
            { key: 'name', header: 'Stagiaire' },
            { key: 'weekAbsences', header: 'Abs. semaine' },
            { key: 'weekPending', header: 'Justif. en attente' },
            { key: 'weekJustified', header: 'Justif. OK (sem.)' },
            { key: 'totalAbsences', header: 'Total absences (année)' },
            {
              key: 'absencesNonJustifiees',
              header: 'Non justifiées (cumul)',
              render: (r) => (
                <span
                  className={cn(
                    'font-semibold',
                    r.absencesNonJustifiees >= 5
                      ? 'text-danger'
                      : r.absencesNonJustifiees >= 3
                        ? 'text-warning'
                        : ''
                  )}
                >
                  {r.absencesNonJustifiees}
                </span>
              ),
            },
          ]}
          data={summaries.map((s) => ({ ...s, id: s.stagiaireId }))}
        />
      </Card>
    </div>
  );
}
