import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { DataTable } from '@/components/shared/DataTable';
import { Spinner } from '@/components/ui/Spinner';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { t } from '@/lib/i18n';
import { PageBackButton } from '@/components/shared/PageBackButton';
import type { Paiement } from '@/types';

export function PaiementPage() {
  const { data, loading } = useCollection<Paiement>(COLLECTIONS.paiements);
  const hasDue = data.some((p) => p.status === 'due');
  const upToDate = !hasDue;

  if (loading) return <Spinner />;

  return (
    <div>
      <PageBackButton fallbackTo="/stagiaire/dashboard" />
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Paiement</h1>
      <Card className={`mb-6 ${upToDate ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
        <p className={`font-bold text-lg ${upToDate ? 'text-success' : 'text-danger'}`}>
          {upToDate ? `${t.status.upToDate} ✓` : t.status.due}
        </p>
      </Card>
      <DataTable
        columns={[
          { key: 'date', header: 'Date', render: (r) => new Date(r.date).toLocaleDateString('fr-FR') },
          { key: 'type', header: 'Type' },
          { key: 'montant', header: 'Montant', render: (r) => `${r.montant} MAD` },
          { key: 'status', header: 'Statut', render: (r) => (
            <Badge variant={r.status === 'paid' ? 'success' : 'danger'}>{r.status}</Badge>
          )},
        ]}
        data={data}
      />
    </div>
  );
}
