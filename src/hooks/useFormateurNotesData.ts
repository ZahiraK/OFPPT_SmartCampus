import { useCallback, useEffect, useMemo, useState } from 'react';
import { MODULE_CATALOG, getModuleCatalogItem } from '@/lib/constants';
import {
  anneeForModuleCode,
  defaultModuleForAnnee,
  filterModulesByAnnee,
  moduleMatchesAnnee,
} from '@/lib/moduleYear';
import { preferredDemoGroupeId } from '@/lib/demoGroupeAliases';
import { fetchGroupesForPole, fetchStagiairesByGroupe } from '@/lib/formateurNotes';
import { isDemoMode } from '@/lib/firebase';
import type { AnneeFormation, Groupe, StagiaireRef } from '@/types';

export interface FormateurNotesFilters {
  groupeId: string;
  moduleCode: string;
  anneeFormation: AnneeFormation;
}

export function useFormateurNotesData(poleId: string | undefined) {
  const [groupes, setGroupes] = useState<Groupe[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  const allModules = useMemo(
    () =>
      poleId
        ? MODULE_CATALOG.filter((m) => !m.poleId || m.poleId === poleId)
        : MODULE_CATALOG,
    [poleId]
  );

  const [filters, setFilters] = useState<FormateurNotesFilters>({
    groupeId: '',
    moduleCode: defaultModuleForAnnee(allModules, 2) ?? 'M205',
    anneeFormation: 2,
  });

  const modulesForYear = useMemo(
    () => filterModulesByAnnee(allModules, filters.anneeFormation),
    [allModules, filters.anneeFormation]
  );

  const [stagiaires, setStagiaires] = useState<StagiaireRef[]>([]);
  const [loadingStagiaires, setLoadingStagiaires] = useState(false);

  useEffect(() => {
    if (!poleId) {
      setGroupes([]);
      setLoadingMeta(false);
      return;
    }
    let cancelled = false;
    setLoadingMeta(true);
    fetchGroupesForPole(poleId)
      .then((list) => {
        if (cancelled) return;
        setGroupes(list);
        setFilters((prev) => {
          const annee = prev.anneeFormation;
          const forYear = filterModulesByAnnee(allModules, annee);
          const moduleCode =
            prev.moduleCode && moduleMatchesAnnee(prev.moduleCode, annee)
              ? prev.moduleCode
              : defaultModuleForAnnee(allModules, annee) ?? forYear[0]?.code ?? 'M205';
          const defaultGroupe =
            prev.groupeId && list.some((g) => g.id === prev.groupeId)
              ? prev.groupeId
              : isDemoMode
                ? preferredDemoGroupeId(list)
                : list[0]?.id ?? '';
          return {
            groupeId: defaultGroupe,
            moduleCode,
            anneeFormation: anneeForModuleCode(moduleCode) ?? annee,
          };
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingMeta(false);
      });
    return () => {
      cancelled = true;
    };
  }, [poleId, allModules]);

  const loadStagiaires = useCallback(async () => {
    if (!filters.groupeId) {
      setStagiaires([]);
      return;
    }
    setLoadingStagiaires(true);
    try {
      const list = await fetchStagiairesByGroupe(filters.groupeId);
      setStagiaires(list);
    } finally {
      setLoadingStagiaires(false);
    }
  }, [filters.groupeId]);

  useEffect(() => {
    void loadStagiaires();
  }, [loadStagiaires]);

  const selectedModule = getModuleCatalogItem(filters.moduleCode);

  const setGroupeId = (groupeId: string) => setFilters((f) => ({ ...f, groupeId }));

  const setModuleCode = (moduleCode: string) => {
    const year = anneeForModuleCode(moduleCode);
    setFilters((f) => ({
      ...f,
      moduleCode,
      anneeFormation: year ?? f.anneeFormation,
    }));
  };

  const setAnneeFormation = (anneeFormation: AnneeFormation) => {
    setFilters((f) => {
      const forYear = filterModulesByAnnee(allModules, anneeFormation);
      const moduleCode = moduleMatchesAnnee(f.moduleCode, anneeFormation)
        ? f.moduleCode
        : defaultModuleForAnnee(allModules, anneeFormation) ?? forYear[0]?.code ?? f.moduleCode;
      return {
        ...f,
        anneeFormation,
        moduleCode,
      };
    });
  };

  const applyNotesContext = useCallback(
    (ctx: Partial<FormateurNotesFilters>) => {
      setFilters((f) => {
        let moduleCode = ctx.moduleCode ?? f.moduleCode;
        let anneeFormation = ctx.anneeFormation ?? f.anneeFormation;
        if (ctx.moduleCode) {
          anneeFormation = anneeForModuleCode(ctx.moduleCode) ?? anneeFormation;
        } else if (ctx.anneeFormation !== undefined) {
          const forYear = filterModulesByAnnee(allModules, ctx.anneeFormation);
          if (!moduleMatchesAnnee(moduleCode, ctx.anneeFormation)) {
            moduleCode =
              defaultModuleForAnnee(allModules, ctx.anneeFormation) ??
              forYear[0]?.code ??
              moduleCode;
          }
          anneeFormation = ctx.anneeFormation;
        }
        const groupeId = ctx.groupeId ?? f.groupeId;
        return { groupeId, moduleCode, anneeFormation };
      });
    },
    [allModules]
  );

  return {
    groupes,
    allModules,
    modulesForYear,
    filters,
    selectedModule,
    stagiaires,
    loading: loadingMeta || loadingStagiaires,
    setGroupeId,
    setModuleCode,
    setAnneeFormation,
    applyNotesContext,
    reloadStagiaires: loadStagiaires,
  };
}
