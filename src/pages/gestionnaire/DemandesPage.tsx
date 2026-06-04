import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { FileText } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { DataTable } from '@/components/shared/DataTable';
import { PageBackButton } from '@/components/shared/PageBackButton';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { isGestionnaireDemande, updateDemande } from '@/lib/demandesService';
import { DEMANDE_STATUS_LABELS } from '@/lib/gradeReclamation';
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

export function GestionnaireDemandesPage() {
  const [filter, setFilter] = useState<StatusFilter>('pending');
  const [selected, setSelected] = useState<Demande | null>(null);
  const [reply, setReply] = useState('');
  const [saving, setSaving] = useState(false);

  const postFilter = useCallback((d: Demande) => isGestionnaireDemande(d), []);

  const { data: demandes, loading } = useCollection<Demande>(
    COLLECTIONS.demandes,
    [],
    true,
    { postFilter }
  );

  const counts = useMemo(() => {
    const c = { all: demandes.length, pending: 0, processing: 0, closed: 0, rejected: 0 };
    for (const d of demandes) c[d.status]++;
    return c;
  }, [demandes]);

  const filtered = useMemo(() => {
    if (filter === 'all') return demandes;
    return demandes.filter((d) => d.status === filter);
  }, [demandes, filter]);

  const openDetail = (d: Demande) => {
    setSelected(d);
    setReply(d.gestionnaireReply ?? '');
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
        gestionnaireReply: text || selected.gestionnaireReply,
      });
      if (updated) {
        setSelected(updated);
        toast.success('Demande mise à jour');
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
        <PageBackButton fallbackTo="/gestionnaire/dashboard" />
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4 mt-2">
          <div>
            <h1 className="text-xl font-bold text-neutral-800 flex items-center gap-2">
              <FileText size={22} className="text-primary" />
              Demandes d&apos;attestation
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              Demandes des stagiaires (attestation de scolarité, etc.) à traiter par le
              gestionnaire.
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
                ? 'Aucune demande d\'attestation en attente.'
                : 'Aucune demande pour ce filtre.'}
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
              { key: 'type', header: 'Type' },
              {
                key: 'message',
                header: 'Message',
                render: (r) => (
                  <span className="text-neutral-600 line-clamp-2 max-w-[220px]">
                    {r.message}
                  </span>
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

          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">{selected.type}</Badge>
              <Badge variant={statusVariant(selected.status)}>
                {DEMANDE_STATUS_LABELS[selected.status]}
              </Badge>
            </div>
            <p className="text-xs text-neutral-400">
              {new Date(selected.createdAt).toLocaleString('fr-FR')}
            </p>
            <p className="font-medium text-neutral-800">
              {selected.stagiaireName ?? selected.stagiaireId}
            </p>
            <p className="text-neutral-700 whitespace-pre-wrap border-t border-neutral-100 pt-3">
              {selected.message}
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-neutral-100 space-y-3">
            <label className="block text-sm font-medium text-neutral-700">
              Réponse au stagiaire
            </label>
            <textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={4}
              className="w-full p-3 border border-neutral-200 rounded-lg text-sm resize-y"
              placeholder="Ex. : votre attestation est prête au secrétariat…"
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
                Clôturer — attestation délivrée
              </Button>
              <Button
                variant="secondary"
                disabled={saving}
                onClick={() => void handleUpdate('rejected', { requireReply: true })}
              >
                Refuser la demande
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
