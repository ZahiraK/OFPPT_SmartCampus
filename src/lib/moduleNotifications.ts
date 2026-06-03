import type { CoursFile } from '@/types';
import { resolveResourceModuleId } from '@/lib/stagiaireModules';

const STORAGE_KEY = 'cmc-module-last-seen';

function readMap(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

function writeMap(map: Record<string, number>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}

export function getModuleLastSeen(moduleId: string): number {
  return readMap()[moduleId] ?? 0;
}

export function markModuleSeen(moduleId: string) {
  const map = readMap();
  map[moduleId] = Date.now();
  writeMap(map);
}

export function getUnreadCountForModule(moduleId: string, items: CoursFile[]): number {
  const lastSeen = getModuleLastSeen(moduleId);
  return items.filter((item) => {
    const mid = resolveResourceModuleId(item.moduleId);
    if (mid !== moduleId) return false;
    return item.uploadDate.getTime() > lastSeen;
  }).length;
}

export function notifyModuleSeenChanged() {
  window.dispatchEvent(new Event('cmc-module-seen-changed'));
}
