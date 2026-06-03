import { Select } from '@/components/ui/Select';
import { academicYearForFormation, labelAnneeFormation } from '@/lib/academicYear';
import type { AnneeFormation, Groupe } from '@/types';
import type { ModuleCatalogItem } from '@/lib/constants';
import { cn } from '@/lib/utils';

const yearTabClass = (active: boolean) =>
  cn(
    'px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap',
    active
      ? 'bg-primary-400 text-white'
      : 'bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-50'
  );

interface GradesContextCardProps {
  groupes: Groupe[];
  modules: ModuleCatalogItem[];
  groupeId: string;
  moduleCode: string;
  anneeFormation: AnneeFormation;
  selectedModuleName?: string;
  stagiaireCount: number;
  loading?: boolean;
  onGroupeChange: (id: string) => void;
  onModuleChange: (code: string) => void;
  onAnneeChange: (annee: AnneeFormation) => void;
}

export function GradesContextCard({
  groupes,
  modules,
  groupeId,
  moduleCode,
  anneeFormation,
  selectedModuleName,
  stagiaireCount,
  loading,
  onGroupeChange,
  onModuleChange,
  onAnneeChange,
}: GradesContextCardProps) {
  return (
    <div className="bg-white shadow-card rounded-xl p-4 mb-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:gap-3">
        <div className="flex gap-1.5 shrink-0" role="tablist" aria-label="Année de formation">
          {([1, 2] as const).map((a) => (
            <button
              key={a}
              type="button"
              role="tab"
              aria-selected={anneeFormation === a}
              className={yearTabClass(anneeFormation === a)}
              onClick={() => onAnneeChange(a)}
            >
              {labelAnneeFormation(a)}
            </button>
          ))}
        </div>

        <div className="grid flex-1 gap-3 sm:grid-cols-2 min-w-0">
          <div className="min-w-0">
            <label className="text-xs font-medium text-neutral-500">Groupe</label>
            <Select
              aria-label="Groupe"
              className="mt-1.5 w-full"
              value={groupeId}
              onChange={onGroupeChange}
              disabled={groupes.length === 0}
              placeholder="Choisir un groupe"
              options={
                groupes.length === 0
                  ? [{ value: '', label: 'Aucun groupe', disabled: true }]
                  : groupes.map((g) => ({ value: g.id, label: g.name }))
              }
            />
          </div>
          <div className="min-w-0">
            <label className="text-xs font-medium text-neutral-500">Module</label>
            <Select
              aria-label="Module"
              className="mt-1.5 w-full"
              value={moduleCode}
              onChange={onModuleChange}
              options={
                modules.length === 0
                  ? [{ value: '', label: 'Aucun module', disabled: true }]
                  : modules.map((m) => ({
                      value: m.code,
                      label: `${m.code} — ${m.name}`,
                    }))
              }
            />
          </div>
        </div>

        {selectedModuleName && (
          <div className="flex flex-wrap gap-2 text-xs text-neutral-500 lg:pb-0.5 lg:justify-end shrink-0">
            <span className="px-2 py-1 rounded-md bg-neutral-100">
              {academicYearForFormation(anneeFormation)}
            </span>
            <span className="px-2 py-1 rounded-md bg-neutral-100">
              {loading
                ? 'Chargement…'
                : `${stagiaireCount} stagiaire${stagiaireCount !== 1 ? 's' : ''}`}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
