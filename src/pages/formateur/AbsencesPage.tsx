import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/shared/DataTable';
import { getDemoCollection } from '@/lib/demoData';
import { toast } from 'sonner';
import { PageBackButton } from '@/components/shared/PageBackButton';

export function AbsencesPage() {
  const data = getDemoCollection<{ id: string; name: string; absences: number; justified: number }>('stagiaires');

  return (
    <div>
      <PageBackButton fallbackTo="/formateur/dashboard" />
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold text-neutral-800">Absences</h1>
        <Button variant="secondary" onClick={() => toast.info('Export simulé')}>Exporter</Button>
      </div>
      <Card>
        <DataTable
          columns={[
            { key: 'name', header: 'Nom' },
            { key: 'absences', header: 'Total abs.' },
            { key: 'justified', header: 'Justifiées' },
            {
              key: 'threshold',
              header: 'Seuil',
              render: (r) => (
                <div className="w-32 h-2 bg-neutral-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${r.absences > 5 ? 'bg-danger' : 'bg-primary-400'}`}
                    style={{ width: `${Math.min((r.absences / 10) * 100, 100)}%` }}
                  />
                </div>
              ),
            },
          ]}
          data={data}
        />
      </Card>
    </div>
  );
}
