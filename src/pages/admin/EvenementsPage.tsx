import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { PageBackButton } from '@/components/shared/PageBackButton';
import type { Evenement } from '@/types';

export function EvenementsPage() {
  const { data, loading } = useCollection<Evenement>(COLLECTIONS.evenements);

  return (
    <div>
      <PageBackButton fallbackTo="/admin/dashboard" />
      <div className="flex justify-between mb-4">
        <h1 className="text-xl font-bold text-neutral-800">Événements</h1>
        <Button>Nouvel événement</Button>
      </div>
      {loading ? <Spinner /> : (
        <div className="grid md:grid-cols-2 gap-4">
          {data.map((e) => (
            <Card key={e.id}>
              <p className="font-bold text-neutral-800">{e.title}</p>
              <p className="text-sm text-primary-400 mt-1">
                {new Date(e.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
              <p className="text-sm text-neutral-600 mt-2">{e.description}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
