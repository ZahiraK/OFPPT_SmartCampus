import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import {
  fetchPendingJustifications,
  reviewJustification,
} from '@/services/justificationService';
import { useAuthStore } from '@/store/authStore';
import type { Justification } from '@/types/notifications';

export function GestionnaireJustificationsPage() {
  const user = useAuthStore((s) => s.user);
  const [list, setList] = useState<Justification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setList(await fetchPendingJustifications());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleReview = async (id: string, status: 'approved' | 'rejected') => {
    await reviewJustification(id, status, user?.uid ?? 'gestionnaire');
    toast.success(status === 'approved' ? 'Justificatif accepté' : 'Justificatif refusé');
    await load();
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <h1 className="text-xl font-bold text-neutral-800 mb-2">Justificatifs d&apos;absence</h1>
      <p className="text-sm text-neutral-500 mb-6">
        Les stagiaires déposent leurs justificatifs après une absence. Validez ou refusez ici.
      </p>

      {list.length === 0 ? (
        <Card>
          <p className="text-sm text-neutral-500">Aucun justificatif en attente.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {list.map((j) => (
            <Card key={j.id}>
              <div className="flex flex-wrap justify-between gap-3 mb-2">
                <div>
                  <p className="font-bold text-neutral-800">{j.stagiaireName ?? j.stagiaireId}</p>
                  <p className="text-sm text-neutral-500">{j.moduleName ?? j.sessionId}</p>
                  <p className="text-xs text-neutral-400 mt-1">
                    {new Date(j.createdAt).toLocaleString('fr-FR')}
                  </p>
                </div>
                <Badge variant="warning">En attente</Badge>
              </div>
              {j.note && <p className="text-sm text-neutral-700 mb-2">{j.note}</p>}
              <a
                href={j.fileURL}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-primary-500 underline"
              >
                Voir le fichier justificatif
              </a>
              <div className="flex gap-2 mt-4">
                <Button size="sm" onClick={() => handleReview(j.id, 'approved')}>
                  Valider
                </Button>
                <Button size="sm" variant="secondary" onClick={() => handleReview(j.id, 'rejected')}>
                  Refuser
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
