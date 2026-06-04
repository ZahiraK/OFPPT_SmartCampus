import type { EdtScheduleRecord, Session } from '@/types';
import { loadJson, saveJson, reviveDates } from './demoStorage';

const SCHEDULES_KEY = 'cmc-edt-schedules';
const SESSIONS_KEY = 'cmc-edt-sessions';

export function loadStoredEdtSchedules(): EdtScheduleRecord[] {
  return reviveDates(loadJson<EdtScheduleRecord>(SCHEDULES_KEY), [
    'importedAt',
    'updatedAt',
    'publishedAt',
  ]);
}

export function saveStoredEdtSchedules(items: EdtScheduleRecord[]): void {
  saveJson(SCHEDULES_KEY, items);
  window.dispatchEvent(new Event('cmc-edt-updated'));
}

export function loadStoredEdtSessions(): Session[] {
  return reviveDates(loadJson<Session>(SESSIONS_KEY), ['dateTime']);
}

export function saveStoredEdtSessions(items: Session[]): void {
  saveJson(SESSIONS_KEY, items);
  window.dispatchEvent(new Event('cmc-edt-updated'));
}
