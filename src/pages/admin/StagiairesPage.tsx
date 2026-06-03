import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/shared/DataTable';
import { getDemoCollection } from '@/lib/demoData';
import { PageBackButton } from '@/components/shared/PageBackButton';

export function StagiairesPage() {
  const data = getDemoCollection<{ id: string; name: string; absences: number }>('stagiaires');

  return (
    <div>
      <PageBackButton fallbackTo="/admin/dashboard" />
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Vue globale stagiaires</h1>
      <Card>
        <DataTable
          columns={[
            { key: 'name', header: 'Nom' },
            { key: 'id', header: 'ID' },
            { key: 'absences', header: 'Absences' },
          ]}
          data={data}
        />
      </Card>
    </div>
  );
}
