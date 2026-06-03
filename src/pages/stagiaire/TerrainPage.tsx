import { useState } from 'react';
import { toast } from 'sonner';
import { Clock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { TerrainCalendar } from '@/components/stagiaire/TerrainCalendar';
import { TerrainCard } from '@/components/stagiaire/TerrainCard';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { formatReservationDate } from '@/lib/terrainUtils';
import { PageBackButton } from '@/components/shared/PageBackButton';
import type { Terrain } from '@/types';

const SLOTS = ['08:00', '10:00', '14:00', '16:00', '18:00'];

export function TerrainPage() {
  const { data: terrains, loading } = useCollection<Terrain>(COLLECTIONS.terrains);
  const [selected, setSelected] = useState<Terrain | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  const resetBooking = () => {
    setSelected(null);
    setSelectedDate(null);
    setSlot(null);
    setConfirm(false);
  };

  const handleConfirm = () => {
    setConfirm(false);
    toast.success('Réservation confirmée');
    resetBooking();
  };

  if (loading) return <Spinner />;

  return (
    <div className="max-w-6xl mx-auto">
      <PageBackButton fallbackTo="/stagiaire/dashboard" />
      <h1 className="text-xl font-bold text-neutral-800 mb-1">Réservation terrains</h1>
      <p className="text-sm text-neutral-500 mb-6">
        Football, basket et volley — choisissez un terrain puis une date (à partir de demain).
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {terrains.map((t) => (
          <TerrainCard key={t.id} terrain={t} onSelect={setSelected} />
        ))}
      </div>

      <Modal
        open={!!selected && !confirm}
        onClose={resetBooking}
        title={selected?.name}
        size="md"
      >
        {selected?.imageUrl && (
          <div className="relative h-28 -mx-6 -mt-2 mb-3 overflow-hidden rounded-t-xl">
            <img
              src={selected.imageUrl}
              alt={selected.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-neutral-900/40 to-transparent" />
          </div>
        )}

        <p className="text-xs font-medium text-neutral-600 mb-2 text-center">Date</p>
        <TerrainCalendar
          selectedDate={selectedDate}
          onSelectDate={(date) => {
            setSelectedDate(date);
            setSlot(null);
          }}
        />

        <div className="mt-4">
          <p className="text-xs font-medium text-neutral-600 mb-2 flex items-center justify-center gap-1">
            <Clock size={14} />
            Créneau
          </p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {SLOTS.map((s) => (
              <button
                key={s}
                type="button"
                disabled={!selectedDate}
                onClick={() => setSlot(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  !selectedDate
                    ? 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
                    : slot === s
                      ? 'bg-primary-400 text-white'
                      : 'bg-neutral-50 text-neutral-700 hover:bg-primary-50 border border-neutral-100'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {selectedDate && (
          <p className="text-[11px] text-primary-600 mt-3 text-center capitalize">
            {formatReservationDate(selectedDate)}
            {slot ? ` · ${slot}` : ''}
          </p>
        )}

        <Button
          className="w-full mt-4"
          size="sm"
          disabled={!selectedDate || !slot}
          onClick={() => setConfirm(true)}
        >
          Réserver
        </Button>
      </Modal>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Confirmer la réservation">
        <p className="text-sm text-neutral-600">
          Confirmer la réservation de <strong>{selected?.name}</strong>
          {selectedDate && (
            <>
              {' '}
              le <strong className="capitalize">{formatReservationDate(selectedDate)}</strong>
            </>
          )}
          {slot && (
            <>
              {' '}
              à <strong>{slot}</strong>
            </>
          )}{' '}
          ?
        </p>
        <Button className="w-full mt-4" onClick={handleConfirm}>
          Confirmer
        </Button>
      </Modal>
    </div>
  );
}
