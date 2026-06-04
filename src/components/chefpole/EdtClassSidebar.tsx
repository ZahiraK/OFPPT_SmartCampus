import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useEstablishmentId } from '@/hooks/useEstablishmentId';
import { listEdtFilieres, type EdtGroupeDef } from '@/lib/edtCatalogScope';
import { cn } from '@/lib/utils';

export type FiliereFilter = 'all' | string;

function filiereTabClasses(code: FiliereFilter, active: boolean): string {
  const base =
    'px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors';
  if (!active) {
    return cn(
      base,
      'bg-white text-neutral-600 border-neutral-200 hover:border-primary-300 hover:text-primary-600'
    );
  }
  if (code === 'all') return cn(base, 'bg-primary-400 text-white border-primary-400 shadow-sm');
  if (code === 'ID') return cn(base, 'bg-violet-500 text-white border-violet-500 shadow-sm');
  if (code === 'DEV') return cn(base, 'bg-primary-400 text-white border-primary-400 shadow-sm');
  if (code === 'GES') return cn(base, 'bg-emerald-600 text-white border-emerald-600 shadow-sm');
  if (code === 'COM') return cn(base, 'bg-amber-500 text-white border-amber-500 shadow-sm');
  return cn(base, 'bg-primary-500 text-white border-primary-500 shadow-sm');
}

function statusDot(published: boolean, hasEdt: boolean) {
  if (published) return 'bg-success ring-2 ring-green-100';
  if (hasEdt) return 'bg-warning ring-2 ring-amber-100';
  return 'bg-neutral-300';
}

interface EdtClassSidebarProps {
  filiereFilter: FiliereFilter;
  onFiliereFilter: (code: FiliereFilter) => void;
  allGroupes: EdtGroupeDef[];
  filteredGroupes: EdtGroupeDef[];
  previewGroupeId: string | null;
  onSelectGroupe: (groupeId: string) => void;
  publishedGroupeIds: Set<string>;
  weekSchedules: { groupeId: string }[];
  isPublished: (groupeId: string) => boolean;
  publishedCount: number;
  draftCount: number;
  totalCount: number;
  missingCount: number;
  onAddClasse: () => void;
}

export function EdtClassSidebar({
  filiereFilter,
  onFiliereFilter,
  allGroupes,
  filteredGroupes,
  previewGroupeId,
  onSelectGroupe,
  publishedGroupeIds,
  weekSchedules,
  isPublished,
  publishedCount,
  draftCount,
  totalCount,
  missingCount,
  onAddClasse,
}: EdtClassSidebarProps) {
  const establishmentId = useEstablishmentId();
  const filieres = listEdtFilieres(establishmentId);
  const tabCounts = (code: FiliereFilter) => {
    const list =
      code === 'all' ? allGroupes : allGroupes.filter((g) => g.filiereCode === code);
    const pub = list.filter((g) => publishedGroupeIds.has(g.groupeId)).length;
    return { pub, total: list.length };
  };

  return (
    <aside className="w-full lg:w-64 shrink-0 flex flex-col rounded-xl bg-white shadow-card border border-neutral-100 overflow-hidden lg:max-h-[min(72vh,760px)]">
      <div className="px-3 pt-3 pb-3 border-b border-neutral-100 bg-gradient-to-b from-primary-50/80 to-white">
        <p className="text-sm font-bold text-neutral-800">Classes</p>
        <p className="text-[11px] text-neutral-500 mt-0.5">
          <span className="text-success font-medium">{publishedCount} publié{publishedCount !== 1 ? 's' : ''}</span>
          {draftCount > 0 && (
            <span className="text-warning font-medium">
              {' '}
              · {draftCount} brouillon{draftCount > 1 ? 's' : ''}
            </span>
          )}
          <span> · {totalCount} au total</span>
          {missingCount > 0 && (
            <span className="text-neutral-500">
              {' '}
              · {missingCount} sans EDT
            </span>
          )}
        </p>

        <div className="flex flex-wrap gap-1.5 mt-3">
          {(['all', ...filieres.map((f) => f.code)] as FiliereFilter[]).map((code) => {
            const { pub, total } = tabCounts(code);
            return (
              <button
                key={code}
                type="button"
                onClick={() => onFiliereFilter(code)}
                className={filiereTabClasses(code, filiereFilter === code)}
              >
                {code === 'all' ? 'Tous' : code}
                <span className="ml-1 opacity-90 font-normal">
                  {pub}/{total}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ul className="flex-1 overflow-y-auto py-1">
        {filteredGroupes.length === 0 ? (
          <li className="px-3 py-6 text-center text-xs text-neutral-500">Aucune classe</li>
        ) : (
          filteredGroupes.map((g) => {
            const hasEdt = weekSchedules.some((s) => s.groupeId === g.groupeId);
            const published = isPublished(g.groupeId);
            const selected = previewGroupeId === g.groupeId;

            return (
              <li key={g.groupeId}>
                <button
                  type="button"
                  onClick={() => onSelectGroupe(g.groupeId)}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-sm border-l-[3px] transition-colors',
                    selected
                      ? 'border-l-primary-400 bg-primary-50 text-primary-800 font-semibold'
                      : 'border-l-transparent text-neutral-700 hover:bg-neutral-50',
                    !hasEdt && !selected && 'text-neutral-400'
                  )}
                >
                  <span
                    className={cn('w-2 h-2 rounded-full shrink-0', statusDot(published, hasEdt))}
                  />
                  <span className="truncate min-w-0">
                    <span className="block truncate">{g.name}</span>
                    {g.name !== g.code && (
                      <span className="block text-[10px] font-normal text-neutral-400 truncate">
                        {g.code}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })
        )}
      </ul>

      <div className="p-2 border-t border-neutral-100 bg-neutral-50/50">
        <Button variant="secondary" size="sm" className="w-full" onClick={onAddClasse}>
          <Plus size={14} className="mr-1" />
          Nouvelle classe
        </Button>
      </div>
    </aside>
  );
}
