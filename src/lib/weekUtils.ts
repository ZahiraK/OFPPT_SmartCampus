/** Semaines calendaires (lundi → dimanche) pour le suivi des absences */

export function getWeekMonday(ref: Date = new Date()): Date {
  const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Clé ISO semaine : 2026-W23 */
export function getWeekKey(ref: Date = new Date()): string {
  const d = new Date(ref);
  d.setHours(12, 0, 0, 0);
  const thursday = new Date(d);
  thursday.setDate(d.getDate() + ((4 - d.getDay() + 7) % 7));
  const yearStart = new Date(thursday.getFullYear(), 0, 1);
  const week = Math.ceil(((thursday.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${thursday.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function isDateInWeek(date: Date, weekKey: string): boolean {
  return getWeekKey(date) === weekKey;
}

export function formatWeekLabel(weekKey: string): string {
  const mon = weekKeyToMonday(weekKey);
  const sun = new Date(mon);
  sun.setDate(sun.getDate() + 6);
  const fmt = (x: Date) =>
    x.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  return `Semaine ${weekKey.replace('-W', ' · ')} (${fmt(mon)} – ${fmt(sun)})`;
}

export function weekKeyToMonday(weekKey: string): Date {
  const [y, wPart] = weekKey.split('-W');
  const year = Number(y);
  const week = Number(wPart);
  const jan4 = new Date(year, 0, 4);
  const day = jan4.getDay() || 7;
  const mon = new Date(jan4);
  mon.setDate(jan4.getDate() - day + 1 + (week - 1) * 7);
  mon.setHours(0, 0, 0, 0);
  return mon;
}

/** Semaines récentes pour le sélecteur (semaine courante en premier) */
export function getRecentWeekKeys(count = 12): string[] {
  const keys: string[] = [];
  const start = getWeekMonday();
  for (let i = 0; i < count; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() - i * 7);
    const k = getWeekKey(d);
    if (!keys.includes(k)) keys.push(k);
  }
  return keys;
}
