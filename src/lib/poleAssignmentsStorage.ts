import { loadJson, saveJson } from './demoStorage';

export type PoleFormateurAssignment = {
  id: string;
  formateurId: string;
  groupeId: string;
  moduleIds: string[];
};

const KEY = 'cmc-pole-formateur-assignments';

export function loadPoleAssignments(): PoleFormateurAssignment[] {
  return loadJson<PoleFormateurAssignment>(KEY);
}

export function savePoleAssignments(items: PoleFormateurAssignment[]): void {
  saveJson(KEY, items);
  window.dispatchEvent(new Event('cmc-pole-assignments-updated'));
}
