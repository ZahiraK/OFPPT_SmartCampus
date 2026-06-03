import { Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export interface PresenceChecklistRow {
  id: string;
  name: string;
  present: boolean;
  note: string;
}

interface PresenceChecklistProps {
  rows: PresenceChecklistRow[];
  onRowsChange: (rows: PresenceChecklistRow[]) => void;
  search: string;
  onSearchChange: (value: string) => void;
  title?: string;
}

export function PresenceChecklist({
  rows,
  onRowsChange,
  search,
  onSearchChange,
  title = 'Liste de présence',
}: PresenceChecklistProps) {
  const filtered = rows.filter((r) => r.name.toLowerCase().includes(search.toLowerCase()));
  const presentCount = rows.filter((r) => r.present).length;

  const updateRow = (id: string, patch: Partial<PresenceChecklistRow>) => {
    onRowsChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  return (
    <Card>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <h3 className="font-bold text-neutral-800">{title}</h3>
        <Badge variant="info">
          {presentCount}/{rows.length} {t.status.present.toLowerCase()}s
        </Badge>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <Button size="sm" onClick={() => onRowsChange(rows.map((r) => ({ ...r, present: true })))}>
          Tous présents
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onRowsChange(rows.map((r) => ({ ...r, present: false })))}
        >
          Tous absents
        </Button>
      </div>

      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full h-10 pl-9 border border-neutral-200 rounded-lg text-sm"
          placeholder="Rechercher un stagiaire..."
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-neutral-500 uppercase bg-neutral-50">
              <th className="text-left p-3 w-8">
                <span className="sr-only">Cocher</span>
              </th>
              <th className="text-left p-3">Stagiaire</th>
              <th className="p-3 text-center">Présent</th>
              <th className="text-left p-3">Note</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr
                key={r.id}
                className={cn(
                  'border-t border-neutral-100',
                  r.present && 'bg-green-50/50'
                )}
              >
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={r.present}
                    onChange={(e) => updateRow(r.id, { present: e.target.checked })}
                    className="w-4 h-4 rounded border-neutral-300 text-primary-400 focus:ring-primary-400"
                  />
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <Avatar name={r.name} size={32} />
                    <span className="font-medium text-neutral-800">{r.name}</span>
                  </div>
                </td>
                <td className="p-3 text-center">
                  <Badge variant={r.present ? 'success' : 'danger'}>
                    {r.present ? t.status.present : t.status.absent}
                  </Badge>
                </td>
                <td className="p-3">
                  <input
                    value={r.note}
                    onChange={(e) => updateRow(r.id, { note: e.target.value })}
                    className="w-full max-w-[200px] h-8 px-2 border border-neutral-200 rounded-lg text-xs"
                    placeholder="Remarque..."
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
