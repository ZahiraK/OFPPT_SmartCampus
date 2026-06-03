import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/shared/DataTable';
import { Spinner } from '@/components/ui/Spinner';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { PageBackButton } from '@/components/shared/PageBackButton';
import type { Demande } from '@/types';

export function DemandesPage() {
  const { data, loading } = useCollection<Demande>(COLLECTIONS.demandes);

  return (
    <div>
      <PageBackButton fallbackTo="/admin/dashboard" />
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Boîte demandes</h1>
      <Card>
        {loading ? <Spinner /> : (
          <DataTable
            columns={[
              { key: 'type', header: 'Type' },
              { key: 'message', header: 'Message' },
              { key: 'status', header: 'Statut', render: (r) => <Badge variant="warning">{r.status}</Badge> },
              { key: 'createdAt', header: 'Date', render: (r) => new Date(r.createdAt).toLocaleDateString('fr-FR') },
            ]}
            data={data}
          />
        )}
      </Card>
    </div>
  );
}
