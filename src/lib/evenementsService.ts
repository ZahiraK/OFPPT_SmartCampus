import type { Evenement } from '@/types';

const STORAGE_KEY = 'cmc-evenements';

function readStored(): Evenement[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as Evenement[]).map((e) => ({
      ...e,
      date: new Date(e.date),
    }));
  } catch {
    return [];
  }
}

function writeStored(items: Evenement[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function loadStoredEvenements(): Evenement[] {
  return readStored();
}

export function addEvenement(event: Omit<Evenement, 'id'>): Evenement {
  const item: Evenement = {
    ...event,
    id: `ev-${Date.now()}`,
  };
  writeStored([...readStored(), item]);
  window.dispatchEvent(new Event('cmc-evenements-updated'));
  return item;
}

export function removeEvenement(id: string) {
  writeStored(readStored().filter((e) => e.id !== id));
  window.dispatchEvent(new Event('cmc-evenements-updated'));
}

export function notifyEvenementsChanged() {
  window.dispatchEvent(new Event('cmc-evenements-updated'));
}
