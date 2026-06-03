import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { MessageSquareWarning } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { DataTable } from '@/components/shared/DataTable';
import { GradeReclamationDetail } from '@/components/formateur/reclamations/GradeReclamationDetail';
import { useAuth } from '@/hooks/useAuth';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import {
  isGradeReclamationForFormateur,
  updateDemande,
} from '@/lib/demandesService';
import {
  DEMANDE_STATUS_LABELS,
  formatGradeReclamationSummary,
  reclamationTargetLabel,
} from '@/lib/gradeReclamation';
import { buildFormateurNotesEditUrl } from '@/lib/formateurNotesNavigation';
import type { Demande } from '@/types';
import { cn } from '@/lib/utils';

type StatusFilter = 'all' | Demande['status'];

const FILTER_TABS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Toutes' },
  { value: 'pending', label: 'En attente' },
  { value: 'processing', label: 'En cours' },
  { value: 'closed', label: 'Clôturées' },
  { value: 'rejected', label: 'Refusées' },
];

const statusVariant = (s: Demande['status']) => {
  const map = {
    pending: 'warning',
    processing: 'info',
    closed: 'success',
    rejected: 'danger',
  } as const;
  return map[s];
};

export function ReclamationsPage() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<StatusFilter>('pending');
  const [selected, setSelected] = useState<Demande | null>(null);
  const [reply, setReply] = useState('');
  const [saving, setSaving] = useState(false);

  const postFilter = useCallback(
    (d: Demande) =>
      !!user?.uid && isGradeReclamationForFormateur(d, user.uid, user.poleId),
    [user?.uid, user?.poleId]
  );

  const { data: reclamations, loading } = useCollection<Demande>(
    COLLECTIONS.demandes,
    [],
    !!user,
    { postFilter }
  );

  const counts = useMemo(() => {
    const c = { all: reclamations.length, pending: 0, processing: 0, closed: 0, rejected: 0 };
    for (const d of reclamations) c[d.status]++;
    return c;
  }, [reclamations]);

  const filtered = useMemo(() => {
    if (filter === 'all') return reclamations;
    return reclamations.filter((d) => d.status === filter);
  }, [reclamations, filter]);

  const openDetail = (d: Demande) => {
    setSelected(d);
    setReply(d.formateurReply ?? '');
  };

  const handleUpdate = async (
    status: Demande['status'],
    options?: { requireReply?: boolean }
  ) => {
    if (!selected) return;
    const text = reply.trim();
    if (options?.requireReply && text.length < 5) {
      toast.error('Ajoutez une réponse au stagiaire (5 caractères minimum).');
      return;
    }
    setSaving(true);
    try {
      const updated = await updateDemande(selected.id, {
        status,
        formateurReply: text || selected.formateurReply,
      });
      if (updated) {
        setSelected(updated);
        toast.success('Réclamation mise à jour');
      }
    } catch {
      toast.error('Erreur lors de la mise à jour');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 min-h-0">
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h1 className="text-xl font-bold text-neutral-800 flex items-center gap-2">
              <MessageSquareWarning size={22} className="text-warning" />
              Réclamations de notes
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              Demandes de vos stagiaires concernant des notes que vous avez publiées.
            </p>
          </div>
          {counts.pending > 0 && (
            <Badge variant="warning">{counts.pending} en attente</Badge>
          )}
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors',
                filter === tab.value
                  ? 'bg-primary-400 text-white border-primary-400'
                  : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary-300'
              )}
            >
              {tab.label}
              <span className="ml-1 opacity-80">
                ({tab.value === 'all' ? counts.all : counts[tab.value]})
              </span>
            </button>
          ))}
        </div>

        {loading ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          <Card className="text-center py-12">
            <p className="text-sm text-neutral-500">
              {filter === 'pending'
                ? 'Aucune réclamation en attente.'
                : 'Aucune réclamation pour ce filtre.'}
            </p>
          </Card>
        ) : (
          <DataTable
            columns={[
              {
                key: 'stagiaire',
                header: 'Stagiaire',
                render: (r) => (
                  <span className="font-medium text-neutral-800">
                    {r.stagiaireName ?? r.stagiaireId}
                  </span>
                ),
              },
              {
                key: 'module',
                header: 'Module',
                render: (r) =>
                  r.gradeReclamation ? (
                    <span>
                      {r.gradeReclamation.moduleCode}
                      <span className="block text-xs text-neutral-400 truncate max-w-[140px]">
                        {formatGradeReclamationSummary(r.gradeReclamation)}
                      </span>
                    </span>
                  ) : (
                    '—'
                  ),
              },
              {
                key: 'status',
                header: 'Statut',
                render: (r) => (
                  <Badge variant={statusVariant(r.status)}>
                    {DEMANDE_STATUS_LABELS[r.status]}
                  </Badge>
                ),
              },
              {
                key: 'createdAt',
                header: 'Date',
                render: (r) => new Date(r.createdAt).toLocaleDateString('fr-FR'),
              },
            ]}
            data={filtered}
            onRowClick={openDetail}
          />
        )}
      </div>

      {selected && (
        <Card className="w-full lg:w-[22rem] xl:w-[26rem] shrink-0 lg:sticky lg:top-4 self-start max-h-[calc(100dvh-8rem)] overflow-y-auto">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-bold text-neutral-800">Traiter la demande</h2>
            <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>
              Fermer
            </Button>
          </div>

          <GradeReclamationDetail demande={selected} />

          {selected.gradeReclamation && (() => {
            const notesUrl = buildFormateurNotesEditUrl(selected);
            if (!notesUrl) return null;
            const meta = selected.gradeReclamation;
            return (
              <Link
                to={notesUrl}
                className="inline-block mt-3 text-sm font-medium text-primary-500 hover:underline"
              >
                Corriger la note ({meta.moduleCode} —{' '}
                {reclamationTargetLabel(meta.target)}) →
              </Link>
            );
          })()}

          <div className="mt-5 pt-4 border-t border-neutral-100 space-y-3">
            <label className="block text-sm font-medium text-neutral-700">
              Réponse au stagiaire
            </label>
            <textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={4}
              className="w-full p-3 border border-neutral-200 rounded-lg text-sm resize-y"
              placeholder="Expliquez votre décision ou les corrections envisagées…"
            />

            <div className="flex flex-col gap-2">
              {selected.status === 'pending' && (
                <Button
                  variant="secondary"
                  disabled={saving}
                  onClick={() => void handleUpdate('processing')}
                >
                  Prendre en charge
                </Button>
              )}
              <Button
                disabled={saving}
                onClick={() => void handleUpdate('closed', { requireReply: true })}
              >
                Clôturer (note corrigée / explication)
              </Button>
              <Button
                variant="secondary"
                disabled={saving}
                onClick={() => void handleUpdate('rejected', { requireReply: true })}
              >
                Refuser la réclamation
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
