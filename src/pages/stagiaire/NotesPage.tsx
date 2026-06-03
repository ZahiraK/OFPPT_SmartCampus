import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { PageBackButton } from '@/components/shared/PageBackButton';
import type { Note } from '@/types';

export function NotesPage() {
  const { data: notes, loading } = useCollection<Note>(COLLECTIONS.notes);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const byModule = notes.reduce<Record<string, Note[]>>((acc, n) => {
    const key = n.moduleName ?? n.moduleId;
    if (!acc[key]) acc[key] = [];
    acc[key].push(n);
    return acc;
  }, {});

  const overall =
    notes.length > 0 ? (notes.reduce((s, n) => s + n.value, 0) / notes.length).toFixed(1) : '—';

  if (loading) return <Spinner />;

  return (
    <div>
      <PageBackButton fallbackTo="/stagiaire/dashboard" />
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Notes</h1>
      <Card className="mb-6 bg-primary-50 border border-primary-100">
        <p className="text-sm text-neutral-600">Moyenne générale</p>
        <p className="text-3xl font-bold text-primary-500">{overall}/20</p>
      </Card>
      <div className="space-y-3">
        {Object.entries(byModule).map(([mod, modNotes]) => {
          const avg = (modNotes.reduce((s, n) => s + n.value, 0) / modNotes.length).toFixed(1);
          const isOpen = open[mod] ?? true;
          return (
            <Card key={mod}>
              <button
                type="button"
                className="w-full flex items-center justify-between"
                onClick={() => setOpen({ ...open, [mod]: !isOpen })}
              >
                <span className="font-bold text-neutral-800">{mod}</span>
                <div className="flex items-center gap-2">
                  <Badge variant="info">{avg}/20</Badge>
                  {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </div>
              </button>
              {isOpen && (
                <table className="w-full mt-4 text-sm">
                  <thead>
                    <tr className="text-xs text-neutral-500 uppercase">
                      <th className="text-left py-2">Type</th>
                      <th className="text-left">Note</th>
                      <th className="text-left">Date</th>
                      <th className="text-left">Appréciation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {modNotes.map((n) => (
                      <tr key={n.id} className="border-t border-neutral-50">
                        <td className="py-2">{n.type}</td>
                        <td className="font-bold">{n.value}/20</td>
                        <td>{new Date(n.date).toLocaleDateString('fr-FR')}</td>
                        <td><Badge variant="success">{n.appreciation ?? 'bien'}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
