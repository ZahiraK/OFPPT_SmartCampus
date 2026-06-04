import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { UserCog, Save, Check } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useEstablishmentId } from '@/hooks/useEstablishmentId';
import {
  filieresWithEdtGroupes,
  getEdtPoleLabel,
  listEdtFilieres,
} from '@/lib/edtCatalogScope';
import {
  ensureDefaultPoleAssignments,
  getAssignmentForGroupe,
  getAssignmentsForFormateur,
  listPoleAssignmentModules,
  listPoleFormateurs,
  removeAssignmentByGroupe,
  upsertAssignment,
} from '@/lib/chefPoleAssignments';
import { cn } from '@/lib/utils';

const FILIERE_BADGE: Record<string, string> = {
  DEV: 'bg-primary-100 text-primary-700',
  ID: 'bg-violet-100 text-violet-700',
  DD: 'bg-amber-100 text-amber-800',
  GES: 'bg-emerald-100 text-emerald-800',
  COM: 'bg-amber-100 text-amber-800',
};

export interface AffectationsPageProps {
  dashboardPath?: string;
}

export function AffectationsPage({ dashboardPath: _dashboardPath = '/chefpole/dashboard' }: AffectationsPageProps) {
  const establishmentId = useEstablishmentId();
  const filieres = listEdtFilieres(establishmentId);
  const formateurs = listPoleFormateurs();
  const modules = listPoleAssignmentModules();
  const [selectedFormateurId, setSelectedFormateurId] = useState(formateurs[0]?.id ?? '');
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

  const [draft, setDraft] = useState<Record<string, { enabled: boolean; moduleIds: string[] }>>({});

  useEffect(() => {
    ensureDefaultPoleAssignments();
    refresh();
  }, [refresh]);

  useEffect(() => {
    const onUpdate = () => refresh();
    window.addEventListener('cmc-pole-assignments-updated', onUpdate);
    return () => window.removeEventListener('cmc-pole-assignments-updated', onUpdate);
  }, [refresh]);

  const filiereSections = useMemo(() => {
    void tick;
    return filieresWithEdtGroupes(establishmentId);
  }, [tick]);

  useEffect(() => {
    if (!selectedFormateurId) return;
    const existing = getAssignmentsForFormateur(selectedFormateurId);
    const next: Record<string, { enabled: boolean; moduleIds: string[] }> = {};
    for (const section of filiereSections) {
      for (const g of section.groupes) {
        const a = existing.find((x) => x.groupeId === g.groupeId);
        next[g.groupeId] = {
          enabled: !!a,
          moduleIds: a?.moduleIds ?? [],
        };
      }
    }
    setDraft(next);
  }, [selectedFormateurId, filiereSections, tick]);

  const assignedCount = Object.values(draft).filter((d) => d.enabled).length;

  const toggleGroupe = (groupeId: string) => {
    setDraft((prev) => {
      const cur = prev[groupeId] ?? { enabled: false, moduleIds: [] };
      return { ...prev, [groupeId]: { ...cur, enabled: !cur.enabled } };
    });
  };

  const toggleModule = (groupeId: string, moduleId: string) => {
    setDraft((prev) => {
      const cur = prev[groupeId] ?? { enabled: true, moduleIds: [] };
      const has = cur.moduleIds.includes(moduleId);
      const moduleIds = has
        ? cur.moduleIds.filter((id) => id !== moduleId)
        : [...cur.moduleIds, moduleId];
      return { ...prev, [groupeId]: { ...cur, enabled: true, moduleIds } };
    });
  };

  const handleSave = () => {
    if (!selectedFormateurId) return;
    let saved = 0;
    for (const section of filiereSections) {
      for (const g of section.groupes) {
        const state = draft[g.groupeId];
        if (!state?.enabled) {
          const other = getAssignmentForGroupe(g.groupeId);
          if (other?.formateurId === selectedFormateurId) {
            removeAssignmentByGroupe(g.groupeId);
          }
          continue;
        }
        if (state.moduleIds.length === 0) {
          toast.error(`${g.code} : sélectionnez au moins un module`);
          return;
        }
        upsertAssignment(selectedFormateurId, g.groupeId, state.moduleIds);
        saved += 1;
      }
    }
    refresh();
    toast.success(
      saved > 0
        ? `Affectations enregistrées (${saved} classe${saved > 1 ? 's' : ''})`
        : 'Aucune classe affectée pour ce formateur'
    );
  };

  const selectedFormateur = formateurs.find((f) => f.id === selectedFormateurId);

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-xl font-bold text-neutral-800 flex items-center gap-2">
          <UserCog className="text-primary-500" size={22} />
          Affectations formateurs
        </h1>
        <p className="text-sm text-neutral-500 mt-1">
          {getEdtPoleLabel(establishmentId)} — classes et modules visibles côté formateur
        </p>
      </div>

      <div className="grid lg:grid-cols-[220px_1fr] gap-6">
        <Card className="!p-3 h-fit">
          <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wide px-2 mb-2">
            Formateurs
          </p>
          <ul className="space-y-0.5">
            {formateurs.map((f) => {
              const count = getAssignmentsForFormateur(f.id).length;
              const active = f.id === selectedFormateurId;
              return (
                <li key={f.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedFormateurId(f.id)}
                    className={cn(
                      'w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors',
                      active
                        ? 'bg-primary-50 text-primary-700 font-semibold'
                        : 'text-neutral-700 hover:bg-neutral-50'
                    )}
                  >
                    <span className="block truncate">{f.name}</span>
                    <span className="text-[11px] text-neutral-500 font-normal">
                      {count} classe{count !== 1 ? 's' : ''}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="space-y-4">
          {selectedFormateur && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-neutral-800">{selectedFormateur.name}</p>
                <p className="text-xs text-neutral-500">{selectedFormateur.email}</p>
              </div>
              <Button onClick={handleSave}>
                <Save size={16} className="mr-1.5" />
                Enregistrer
              </Button>
            </div>
          )}

          {filieres.map((filiere) => {
            const section = filiereSections.find((s) => s.filiere.code === filiere.code);
            if (!section?.groupes.length) return null;
            return (
              <Card key={filiere.code} className="!p-4">
                <div className="flex items-center gap-2 mb-4">
                  <Badge className={FILIERE_BADGE[filiere.code]}>{filiere.code}</Badge>
                  <h2 className="font-semibold text-neutral-800">{filiere.label}</h2>
                </div>
                <ul className="space-y-4">
                  {section.groupes.map((g) => {
                    const state = draft[g.groupeId] ?? { enabled: false, moduleIds: [] };
                    const otherAssign = getAssignmentForGroupe(g.groupeId);
                    const takenByOther =
                      otherAssign != null &&
                      otherAssign.formateurId !== selectedFormateurId &&
                      !state.enabled;

                    return (
                      <li
                        key={g.groupeId}
                        className={cn(
                          'rounded-xl border p-4 transition-colors',
                          state.enabled
                            ? 'border-primary-200 bg-primary-50/30'
                            : 'border-neutral-100 bg-neutral-50/50'
                        )}
                      >
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            className="mt-1 rounded border-neutral-300 text-primary-500"
                            checked={state.enabled}
                            disabled={!!takenByOther}
                            onChange={() => toggleGroupe(g.groupeId)}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-neutral-800">{g.code}</span>
                              <span className="text-sm text-neutral-600">{g.name}</span>
                              {g.annee && (
                                <span className="text-[10px] text-neutral-400">
                                  {g.annee}ère année
                                </span>
                              )}
                            </div>
                            {takenByOther && otherAssign && (
                              <p className="text-xs text-amber-700 mt-1">
                                Déjà affectée à un autre formateur — décochez chez l&apos;autre
                                formateur pour réassigner.
                              </p>
                            )}
                          </div>
                        </label>

                        {state.enabled && (
                          <div className="mt-3 pl-7">
                            <p className="text-xs font-medium text-neutral-500 mb-2">Modules</p>
                            <div className="flex flex-wrap gap-2">
                              {modules.map((m) => {
                                const on = state.moduleIds.includes(m.id);
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => toggleModule(g.groupeId, m.id)}
                                    className={cn(
                                      'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors',
                                      on
                                        ? 'bg-primary-400 text-white border-primary-400'
                                        : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary-300'
                                    )}
                                  >
                                    {on && <Check size={12} />}
                                    {m.code}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </Card>
            );
          })}

          <p className="text-xs text-neutral-400 text-center">
            {assignedCount} classe{assignedCount !== 1 ? 's' : ''} cochée
            {assignedCount !== 1 ? 's' : ''} — cliquez sur Enregistrer pour appliquer
          </p>
        </div>
      </div>
    </div>
  );
}
