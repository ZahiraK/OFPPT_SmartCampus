import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { PageBackButton } from '@/components/shared/PageBackButton';
import type { Terrain } from '@/types';

export function TerrainsPage() {
  const { data, loading } = useCollection<Terrain>(COLLECTIONS.terrains);

  return (
    <div>
      <PageBackButton fallbackTo="/admin/dashboard" />
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Calendrier terrains</h1>
      {loading ? <Spinner /> : (
        <div className="grid md:grid-cols-3 gap-4">
          {data.map((t) => (
            <Card key={t.id}>
              <p className="font-bold">{t.name}</p>
              <p className="text-sm text-neutral-500">Capacité: {t.capacity}</p>
              <Badge variant={t.available ? 'success' : 'danger'} className="mt-2">
                {t.available ? 'Disponible' : 'Occupé'}
              </Badge>
              <div className="mt-4 grid grid-cols-7 gap-1">
                {Array.from({ length: 14 }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-6 rounded text-[8px] flex items-center justify-center ${
                      i % 3 === 0 ? 'bg-primary-100 text-primary-600' : 'bg-neutral-50'
                    }`}
                  />
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
