const GRADES_KEY = 'cmc-module-grades';
const COURS_KEY = 'cmc-cours-extra';
const DEMANDES_KEY = 'cmc-demandes-extra';

export function loadJson<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as T[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveJson<T>(key: string, items: T[]): void {
  localStorage.setItem(key, JSON.stringify(items));
}

export function loadStoredGrades<T>(): T[] {
  return loadJson<T>(GRADES_KEY);
}

export function saveStoredGrades<T>(items: T[]): void {
  saveJson(GRADES_KEY, items);
}

export function loadStoredCours<T>(): T[] {
  return loadJson<T>(COURS_KEY);
}

export function saveStoredCours<T>(items: T[]): void {
  saveJson(COURS_KEY, items);
}

export function loadStoredDemandes<T>(): T[] {
  return loadJson<T>(DEMANDES_KEY);
}

export function saveStoredDemandes<T>(items: T[]): void {
  saveJson(DEMANDES_KEY, items);
}

export function reviveDates<T extends object>(items: T[], fields: string[]): T[] {
  return items.map((item) => {
    const copy = { ...item } as Record<string, unknown>;
    for (const f of fields) {
      const v = copy[f];
      if (typeof v === 'string') copy[f] = new Date(v);
    }
    return copy as T;
  });
}
