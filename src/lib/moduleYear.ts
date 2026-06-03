import type { AnneeFormation } from '@/types';
import type { ModuleCatalogItem } from '@/lib/constants';
import { getModuleCatalogItem } from '@/lib/constants';

/** M1xx → 1ère année, M2xx → 2ème année (convention OFPPT / CMC) */
export function anneeFromModuleCode(moduleCode: string): AnneeFormation | null {
  const match = moduleCode.trim().toUpperCase().match(/^M(\d)/);
  if (!match) return null;
  if (match[1] === '1') return 1;
  if (match[1] === '2') return 2;
  return null;
}

export function anneeForCatalogModule(
  m: Pick<ModuleCatalogItem, 'code' | 'anneeFormation'>
): AnneeFormation | null {
  if (m.anneeFormation === 1 || m.anneeFormation === 2) return m.anneeFormation;
  return anneeFromModuleCode(m.code);
}

export function anneeForModuleCode(moduleCode: string): AnneeFormation | null {
  const item = getModuleCatalogItem(moduleCode);
  if (item) return anneeForCatalogModule(item);
  return anneeFromModuleCode(moduleCode);
}

export function moduleMatchesAnnee(moduleCode: string, annee: AnneeFormation): boolean {
  const derived = anneeForModuleCode(moduleCode);
  return derived === null || derived === annee;
}

export function filterModulesByAnnee(
  modules: ModuleCatalogItem[],
  annee: AnneeFormation
): ModuleCatalogItem[] {
  return modules.filter((m) => {
    const derived = anneeForCatalogModule(m);
    return derived === null || derived === annee;
  });
}

export function defaultModuleForAnnee(
  modules: ModuleCatalogItem[],
  annee: AnneeFormation
): string | undefined {
  return filterModulesByAnnee(modules, annee)[0]?.code;
}
