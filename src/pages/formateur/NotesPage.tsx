import { useState } from 'react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { appreciationFromNote } from '@/lib/utils';
import { PageBackButton } from '@/components/shared/PageBackButton';
import { getDemoCollection } from '@/lib/demoData';

export function NotesPage() {
  const stagiaires = getDemoCollection<{ id: string; name: string }>('stagiaires');
  const [notes, setNotes] = useState<Record<string, number>>(
    Object.fromEntries(stagiaires.map((s) => [s.id, 0]))
  );

  return (
    <div>
      <PageBackButton fallbackTo="/formateur/dashboard" />
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Saisie des notes</h1>
      <div className="flex flex-wrap gap-3 mb-6">
        <select className="h-10 px-3 border rounded-lg text-sm"><option>Groupe Digital 1</option></select>
        <select className="h-10 px-3 border rounded-lg text-sm"><option>Développement Web</option></select>
      </div>
      <Card>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-neutral-500 uppercase bg-neutral-50">
              <th className="text-left p-3">Nom</th>
              <th className="text-left p-3">Note /20</th>
              <th className="text-left p-3">Appréciation</th>
            </tr>
          </thead>
          <tbody>
            {stagiaires.map((s) => {
              const v = notes[s.id] ?? 0;
              return (
                <tr key={s.id} className="border-t border-neutral-100">
                  <td className="p-3 font-medium">{s.name}</td>
                  <td className="p-3">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={v || ''}
                      onChange={(e) => setNotes({ ...notes, [s.id]: Number(e.target.value) })}
                      className="w-20 h-9 px-2 border rounded-lg"
                    />
                  </td>
                  <td className="p-3">
                    {v > 0 && <Badge variant="info">{appreciationFromNote(v)}</Badge>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="flex gap-2 mt-4">
          <Button variant="secondary" onClick={() => toast.info('Brouillon enregistré')}>Enregistrer brouillon</Button>
          <Button onClick={() => toast.success('Notes publiées')}>Publier</Button>
        </div>
      </Card>
    </div>
  );
}
