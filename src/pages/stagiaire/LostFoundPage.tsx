import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { PageBackButton } from '@/components/shared/PageBackButton';
import type { LostItem } from '@/types';

export function LostFoundPage() {
  const { data, loading } = useCollection<LostItem>(COLLECTIONS.lostItems);
  const [open, setOpen] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string>('all');

  const filtered = data.filter((i) => {
    const matchSearch = i.description.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || i.status === filter;
    return matchSearch && matchFilter;
  });

  const analyze = async () => {
    setAnalyzing(true);
    await new Promise((r) => setTimeout(r, 2000));
    setTags(['électronique', 'noir', 'casque']);
    setAnalyzing(false);
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <PageBackButton fallbackTo="/stagiaire/dashboard" />
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Objets trouvés</h1>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher..."
            className="w-full h-10 pl-10 pr-3 border border-neutral-200 rounded-lg"
          />
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-10 px-3 border rounded-lg">
          <option value="all">Tous</option>
          <option value="perdu">Perdu</option>
          <option value="trouvé">Trouvé</option>
          <option value="réclamé">Réclamé</option>
        </select>
      </div>
      <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
        {filtered.map((item) => (
          <Card key={item.id} className="break-inside-avoid">
            <div className="h-32 bg-neutral-100 rounded-lg mb-3" />
            <p className="font-medium text-neutral-800">{item.description}</p>
            <div className="flex flex-wrap gap-1 mt-2">
              {item.tags.map((tag) => (
                <Badge key={tag} variant="neutral">{tag}</Badge>
              ))}
            </div>
            <div className="flex justify-between mt-3">
              <Badge variant={item.status === 'trouvé' ? 'success' : 'warning'}>{item.status}</Badge>
              <span className="text-xs text-neutral-400">
                {item.createdAt ? new Date(item.createdAt).toLocaleDateString('fr-FR') : ''}
              </span>
            </div>
          </Card>
        ))}
      </div>
      <Button onClick={() => setOpen(true)} className="fixed bottom-6 right-6 rounded-full w-14 h-14 !p-0 shadow-card-hover">
        <Plus size={24} />
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Signaler un objet">
        <input type="file" className="w-full text-sm mb-3" />
        <textarea rows={3} className="w-full p-3 border rounded-lg text-sm" placeholder="Description..." />
        <Button className="w-full mt-3" onClick={analyze} disabled={analyzing}>
          {analyzing ? 'Analyse...' : 'Analyser avec IA'}
        </Button>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {tags.map((t) => <Badge key={t} variant="info">{t}</Badge>)}
          </div>
        )}
        <Button className="w-full mt-4" onClick={() => setOpen(false)}>Publier</Button>
      </Modal>
    </div>
  );
}
