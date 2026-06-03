import { useState } from 'react';
import { toast } from 'sonner';
import { Clock, Cpu } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { TerrainCalendar } from '@/components/stagiaire/TerrainCalendar';
import { PageBackButton } from '@/components/shared/PageBackButton';
import { formatReservationDate } from '@/lib/terrainUtils';
import { cn } from '@/lib/utils';

const DOMAINS = [
  { id: 'mecanique', label: 'Mécanique', desc: 'Usinage, prototypage, pièces' },
  { id: 'electrique', label: 'Électrique', desc: 'Circuits, câblage, automatisme' },
  { id: 'robotique', label: 'Robotique', desc: 'Arduino, capteurs, programmation' },
] as const;

const SLOTS = ['09:00', '11:00', '14:00', '16:00'];

export function FabLabPage() {
  const [domain, setDomain] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  const canSubmit = domain && selectedDate && slot;

  const handleConfirm = () => {
    setConfirm(false);
    toast.success('Pré-réservation FabLab enregistrée');
    setDomain(null);
    setSelectedDate(null);
    setSlot(null);
  };

  return (
    <div className="max-w-lg mx-auto">
      <PageBackButton fallbackTo="/stagiaire/dashboard" />
      <div className="flex items-center gap-3 mb-1">
        <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
          <Cpu size={22} />
        </div>
        <h1 className="text-xl font-bold text-neutral-800">FabLab CMC</h1>
      </div>
      <p className="text-sm text-neutral-500 mb-6">
        Réservez une journée au FabLab CMC pour vos projets mécaniques, électriques ou robotiques.
      </p>

      <p className="text-xs font-medium text-neutral-600 mb-2">Domaine</p>
      <div className="grid gap-2 mb-6">
        {DOMAINS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDomain(d.id)}
            className={cn(
              'text-left p-3 rounded-xl border transition-colors',
              domain === d.id
                ? 'border-amber-400 bg-amber-50'
                : 'border-neutral-100 bg-white hover:border-amber-200'
            )}
          >
            <p className="text-sm font-semibold text-neutral-800">{d.label}</p>
            <p className="text-xs text-neutral-500">{d.desc}</p>
          </button>
        ))}
      </div>

      <p className="text-xs font-medium text-neutral-600 mb-2 text-center">Date souhaitée</p>
      <TerrainCalendar
        selectedDate={selectedDate}
        onSelectDate={(date) => {
          setSelectedDate(date);
          setSlot(null);
        }}
      />

      <div className="mt-5">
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
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                !selectedDate && 'bg-neutral-100 text-neutral-400 cursor-not-allowed',
                selectedDate && slot === s && 'bg-amber-500 text-white',
                selectedDate && slot !== s && 'bg-neutral-50 border border-neutral-100 hover:bg-amber-50'
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {selectedDate && domain && (
        <p className="text-[11px] text-amber-700 mt-4 text-center capitalize">
          {DOMAINS.find((d) => d.id === domain)?.label} · {formatReservationDate(selectedDate)}
          {slot ? ` · ${slot}` : ''}
        </p>
      )}

      <Button
        className="w-full mt-5 bg-amber-600 hover:bg-amber-700"
        disabled={!canSubmit}
        onClick={() => setConfirm(true)}
      >
        Envoyer la pré-réservation
      </Button>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Confirmer la pré-réservation">
        <p className="text-sm text-neutral-600">
          Confirmer votre demande FabLab ({DOMAINS.find((d) => d.id === domain)?.label})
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
        <Button className="w-full mt-4 bg-amber-600 hover:bg-amber-700" onClick={handleConfirm}>
          Confirmer
        </Button>
      </Modal>
    </div>
  );
}
