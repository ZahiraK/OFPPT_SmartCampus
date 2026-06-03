import { useState } from 'react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { PageBackButton } from '@/components/shared/PageBackButton';
import type { Terrain } from '@/types';

const SLOTS = ['08:00', '10:00', '14:00', '16:00', '18:00'];

export function TerrainPage() {
  const { data: terrains, loading } = useCollection<Terrain>(COLLECTIONS.terrains);
  const [selected, setSelected] = useState<Terrain | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  const handleConfirm = () => {
    setConfirm(false);
    setSelected(null);
    toast.success('Réservation confirmée');
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <PageBackButton fallbackTo="/stagiaire/dashboard" />
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Réservation terrains</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {terrains.map((t) => (
          <Card key={t.id} hover onClick={() => setSelected(t)} className="overflow-hidden !p-0">
            <div className="h-32 bg-gradient-to-br from-primary-400 to-primary-600 relative">
              <div className="absolute inset-0 bg-neutral-900/20" />
              <div className="absolute bottom-3 left-3 text-white">
                <p className="font-bold">{t.name}</p>
                <p className="text-xs opacity-90">Capacité: {t.capacity}</p>
              </div>
              <span className={`absolute top-3 right-3 w-3 h-3 rounded-full ${t.available ? 'bg-success' : 'bg-danger'}`} />
            </div>
          </Card>
        ))}
      </div>
      <Modal open={!!selected && !confirm} onClose={() => setSelected(null)} title={selected?.name}>
        <div className="grid grid-cols-5 gap-2">
          {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'].map((d) => (
            <div key={d} className="text-center text-xs font-medium text-neutral-500">{d}</div>
          ))}
          {SLOTS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSlot(s)}
              className={`col-span-5 sm:col-span-1 py-2 rounded-lg text-sm ${
                slot === s ? 'bg-primary-400 text-white' : 'bg-neutral-50 text-neutral-700 hover:bg-primary-50'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <Button className="w-full mt-4" disabled={!slot} onClick={() => setConfirm(true)}>Réserver</Button>
      </Modal>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Confirmer">
        <p className="text-sm text-neutral-600">Confirmer la réservation de {selected?.name} à {slot} ?</p>
        <Button className="w-full mt-4" onClick={handleConfirm}>Confirmer</Button>
      </Modal>
    </div>
  );
}
