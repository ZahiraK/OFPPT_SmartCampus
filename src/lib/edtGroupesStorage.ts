import type { DigitalFiliereCode } from '@/types';
import { edtGroupesExtraStorageKey } from './edtEstablishment';
import { loadJson, saveJson } from './demoStorage';

/** @deprecated — lecture seule pour migration CMC */
export const POLE_GROUPES_STORAGE_KEY = 'cmc-pole-digital-groupes-extra';

export type StoredDigitalGroupe = {
  code: string;
  name: string;
  filiereCode: DigitalFiliereCode;
  groupeId: string;
  annee?: '1' | '2';
};

function loadWithLegacy(key: string): StoredDigitalGroupe[] {
  const primary = loadJson<StoredDigitalGroupe>(key);
  if (primary.length > 0 || key === POLE_GROUPES_STORAGE_KEY) return primary;
  return loadJson<StoredDigitalGroupe>(POLE_GROUPES_STORAGE_KEY);
}

export function loadExtraDigitalGroupes(): StoredDigitalGroupe[] {
  return loadWithLegacy(edtGroupesExtraStorageKey('cmc'));
}

export function saveExtraDigitalGroupes(items: StoredDigitalGroupe[]): void {
  saveJson(edtGroupesExtraStorageKey('cmc'), items);
  window.dispatchEvent(new Event('cmc-pole-groupes-updated'));
}
