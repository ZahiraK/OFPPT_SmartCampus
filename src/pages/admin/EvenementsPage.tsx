import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { EvenementCard } from '@/components/stagiaire/evenements/EvenementCard';
import { useCollection } from '@/hooks/useFirestore';
import { addEvenement, removeEvenement } from '@/lib/evenementsService';
import { COLLECTIONS } from '@/lib/constants';
import { PageBackButton } from '@/components/shared/PageBackButton';
import type { Evenement } from '@/types';

const POSTER_PRESETS = [
  { label: 'Mini CAN (foot)', url: '/events/mini-can-2026.png' },
  { label: 'Journée de la Terre', url: '/events/journee-terre.png' },
  { label: 'Concours Quran', url: '/events/concours-quran.png' },
] as const;

export function EvenementsPage() {
  const { data, loading } = useCollection<Evenement>(COLLECTIONS.evenements);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [posterUrl, setPosterUrl] = useState<string>(POSTER_PRESETS[0].url);

  const upcoming = [...data].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setLocation('');
    setDate('');
    setTime('10:00');
    setPosterUrl(POSTER_PRESETS[0].url);
  };

  const handleCreate = () => {
    if (!title.trim() || !date) {
      toast.error('Titre et date obligatoires');
      return;
    }
    const [y, m, d] = date.split('-').map(Number);
    const [hh, mm] = time.split(':').map(Number);
    const eventDate = new Date(y, m - 1, d, hh, mm, 0, 0);

    addEvenement({
      title: title.trim(),
      description: description.trim() || 'Événement campus',
      location: location.trim() || undefined,
      date: eventDate,
      posterUrl: posterUrl || undefined,
      poleId: 'pole-digital',
    });

    toast.success('Événement publié');
    setOpen(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    removeEvenement(id);
    toast.success('Événement supprimé');
  };

  return (
    <div>
      <PageBackButton fallbackTo="/admin/dashboard" />
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-800">Événements campus</h1>
          <p className="text-sm text-neutral-500 mt-1">
            Publiez des affiches au format poster — visibles par les stagiaires CMC et OFPPT.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus size={18} className="mr-2" />
          Nouvel événement
        </Button>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {upcoming.map((e) => (
            <div key={e.id} className="relative group">
              <EvenementCard event={e} />
              {e.id.startsWith('ev-') && !['ev-past', 'ev-mini-can', 'ev-terre', 'ev-quran'].includes(e.id) && (
                <button
                  type="button"
                  onClick={() => handleDelete(e.id)}
                  className="absolute top-2 right-2 p-2 rounded-lg bg-white/90 text-danger opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                  title="Supprimer"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Nouvel événement" size="lg">
        <p className="text-sm text-neutral-500 mb-4">
          Choisissez une affiche (même cadre que les exemples campus) et renseignez les informations.
        </p>
        <div className="grid sm:grid-cols-3 gap-2 mb-4">
          {POSTER_PRESETS.map((p) => (
            <button
              key={p.url}
              type="button"
              onClick={() => setPosterUrl(p.url)}
              className={`rounded-xl overflow-hidden border-2 transition-colors ${
                posterUrl === p.url ? 'border-primary-400' : 'border-neutral-100 hover:border-primary-200'
              }`}
            >
              <img src={p.url} alt={p.label} className="w-full aspect-[3/4] object-cover" />
              <span className="block text-[10px] font-medium py-1.5 px-1 text-neutral-600 bg-neutral-50">
                {p.label}
              </span>
            </button>
          ))}
        </div>
        <div className="space-y-3">
          <Input label="Titre" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <Input label="Lieu" value={location} onChange={(e) => setLocation(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <Input label="Heure" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        </div>
        <Button className="w-full mt-5" onClick={handleCreate}>
          Publier l&apos;événement
        </Button>
      </Modal>
    </div>
  );
}
