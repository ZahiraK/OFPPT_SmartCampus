import { useState } from 'react';
import { Download } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import type { CoursFile } from '@/types';

const TABS = ['cours', 'tp', 'correction'] as const;

export function CoursPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('cours');
  const { data: files, loading } = useCollection<CoursFile>(COLLECTIONS.cours);
  const filtered = files.filter((f) => f.type === tab || (tab === 'tp' && f.type === 'tp'));

  if (loading) return <Spinner />;

  return (
    <div>
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Cours & ressources</h1>
      <div className="flex gap-2 mb-6">
        {(['Cours', 'TPs', 'Corrections'] as const).map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setTab(TABS[i])}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              tab === TABS[i] ? 'bg-primary-400 text-white' : 'bg-white text-neutral-600 border border-neutral-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((f) => (
          <Card key={f.id} hover>
            <div className="flex justify-between items-start">
              <div>
                <p className="font-bold text-neutral-800">{f.name}</p>
                <Badge variant="info" className="mt-1">{f.type}</Badge>
                <p className="text-xs text-neutral-400 mt-2">
                  {new Date(f.uploadDate).toLocaleDateString('fr-FR')} · {f.formateurName}
                </p>
              </div>
              <Button size="sm" variant="ghost"><Download size={18} className="text-primary-400" /></Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
