import type { DigitalFiliereCode } from '@/types';
import { loadJson, saveJson } from './demoStorage';

export const POLE_GROUPES_STORAGE_KEY = 'cmc-pole-digital-groupes-extra';

export type StoredDigitalGroupe = {
  code: string;
  name: string;
  filiereCode: DigitalFiliereCode;
  groupeId: string;
  annee?: '1' | '2';
};

export function loadExtraDigitalGroupes(): StoredDigitalGroupe[] {
  return loadJson<StoredDigitalGroupe>(POLE_GROUPES_STORAGE_KEY);
}

export function saveExtraDigitalGroupes(items: StoredDigitalGroupe[]): void {
  saveJson(POLE_GROUPES_STORAGE_KEY, items);
  window.dispatchEvent(new Event('cmc-pole-groupes-updated'));
}
