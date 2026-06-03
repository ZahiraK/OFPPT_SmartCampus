import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/shared/DataTable';
import { Spinner } from '@/components/ui/Spinner';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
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
  const { data, loading } = useCollection<Demande>(COLLECTIONS.demandes);

  return (
    <div>
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Boîte demandes</h1>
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
