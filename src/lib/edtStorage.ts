import type { EdtScheduleRecord, Session } from '@/types';
import { edtSchedulesStorageKey, edtSessionsStorageKey } from './edtEstablishment';
import { loadJson, saveJson, reviveDates } from './demoStorage';

const LEGACY_SCHEDULES_KEY = 'cmc-edt-schedules';
const LEGACY_SESSIONS_KEY = 'cmc-edt-sessions';

function loadWithLegacy<T extends object>(
  primaryKey: string,
  legacyKey: string,
  dateFields: string[]
): T[] {
  const primary = reviveDates(loadJson<T>(primaryKey), dateFields) as T[];
  if (primary.length > 0 || primaryKey === legacyKey) return primary;
  return reviveDates(loadJson<T>(legacyKey), dateFields) as T[];
}

export function loadStoredEdtSchedules(): EdtScheduleRecord[] {
  const key = edtSchedulesStorageKey();
  return loadWithLegacy<EdtScheduleRecord>(key, LEGACY_SCHEDULES_KEY, [
    'importedAt',
    'updatedAt',
    'publishedAt',
  ]);
}

export function saveStoredEdtSchedules(items: EdtScheduleRecord[]): void {
  saveJson(edtSchedulesStorageKey(), items);
  window.dispatchEvent(new Event('cmc-edt-updated'));
}

export function loadStoredEdtSessions(): Session[] {
  const key = edtSessionsStorageKey();
  return loadWithLegacy<Session>(key, LEGACY_SESSIONS_KEY, ['dateTime']);
}

export function saveStoredEdtSessions(items: Session[]): void {
  saveJson(edtSessionsStorageKey(), items);
  window.dispatchEvent(new Event('cmc-edt-updated'));
}
