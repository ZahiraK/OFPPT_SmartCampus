import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/shared/DataTable';
import { getDemoCollection } from '@/lib/demoData';
import { PageBackButton } from '@/components/shared/PageBackButton';

export function AbsencesPage() {
  const data = getDemoCollection<{ id: string; name: string; absences: number; justified: number }>('stagiaires');

  return (
    <div>
      <PageBackButton fallbackTo="/admin/dashboard" />
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Validation absences</h1>
      <Card>
        <DataTable
          columns={[
            { key: 'name', header: 'Stagiaire' },
            { key: 'absences', header: 'Absences' },
            { key: 'justified', header: 'Justifiées' },
          ]}
          data={data}
          actions={() => (
            <>
              <Button size="sm" variant="ghost">Valider</Button>
              <Button size="sm" variant="danger">Rejeter</Button>
            </>
          )}
        />
      </Card>
    </div>
  );
}
