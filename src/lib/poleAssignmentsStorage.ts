import { edtAssignmentsStorageKey } from './edtEstablishment';
import { loadJson, saveJson } from './demoStorage';

export type PoleFormateurAssignment = {
  id: string;
  formateurId: string;
  groupeId: string;
  moduleIds: string[];
};

const LEGACY_KEY = 'cmc-pole-formateur-assignments';

function loadWithLegacy(): PoleFormateurAssignment[] {
  const key = edtAssignmentsStorageKey();
  const primary = loadJson<PoleFormateurAssignment>(key);
  if (primary.length > 0 || key === LEGACY_KEY) return primary;
  return loadJson<PoleFormateurAssignment>(LEGACY_KEY);
}

export function loadPoleAssignments(): PoleFormateurAssignment[] {
  return loadWithLegacy();
}

export function savePoleAssignments(items: PoleFormateurAssignment[]): void {
  saveJson(edtAssignmentsStorageKey(), items);
  window.dispatchEvent(new Event('cmc-pole-assignments-updated'));
}
