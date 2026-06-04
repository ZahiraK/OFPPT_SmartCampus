import { useCallback } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/shared/DataTable';
import { Spinner } from '@/components/ui/Spinner';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { isGestionnaireDemande } from '@/lib/demandesService';
import {
  DEMANDE_STATUS_LABELS,
  formatGradeReclamationSummary,
} from '@/lib/gradeReclamation';
import type { Demande } from '@/types';

const statusVariant = (s: Demande['status']) => {
  const map = {
    pending: 'warning',
    processing: 'info',
    closed: 'success',
    rejected: 'danger',
  } as const;
  return map[s];
};

export function DemandesPage() {
  const postFilter = useCallback((d: Demande) => !isGestionnaireDemande(d), []);
  const { data, loading } = useCollection<Demande>(COLLECTIONS.demandes, [], true, {
    postFilter,
  });

  return (
    <div>
      <h1 className="text-xl font-bold text-neutral-800 mb-2">Boîte demandes</h1>
      <p className="text-sm text-neutral-500 mb-4">
        Les demandes d&apos;attestation sont traitées par le{' '}
        <strong>gestionnaire</strong>.
      </p>
      <Card>
        {loading ? (
          <Spinner />
        ) : (
          <DataTable
            columns={[
              { key: 'type', header: 'Type' },
              {
                key: 'stagiaire',
                header: 'Stagiaire',
                render: (r) => r.stagiaireName ?? r.stagiaireId,
              },
              {
                key: 'sujet',
                header: 'Sujet',
                render: (r) =>
                  r.gradeReclamation ? (
                    <span className="text-primary-600 font-medium">
                      {formatGradeReclamationSummary(r.gradeReclamation)}
                    </span>
                  ) : (
                    r.message.slice(0, 50) + (r.message.length > 50 ? '…' : '')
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
            data={data}
          />
        )}
      </Card>
    </div>
  );
}
