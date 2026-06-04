import { listDigitalGroupes } from './edtCatalog';
import { getEdtWeekSummary, weekStartIso } from './edtScheduleService';
const REMINDER_WEEK_KEY = 'cmc-chef-edt-sunday-reminder-week';

function loadReminderWeek(): string | null {
  try {
    return localStorage.getItem(REMINDER_WEEK_KEY);
  } catch {
    return null;
  }
}

function saveReminderWeek(weekStart: string): void {
  localStorage.setItem(REMINDER_WEEK_KEY, weekStart);
}
import { pushNotification } from './notificationStore';
import { getWeekRange } from './utils';

/** Lundi de la semaine à préparer (le dimanche = semaine qui commence le lendemain) */
export function getUpcomingWeekStartFromSunday(sunday: Date = new Date()): string {
  const d = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate());
  if (d.getDay() !== 0) {
    return weekStartIso(d);
  }
  d.setDate(d.getDate() + 1);
  return weekStartIso(d);
}

/**
 * Rappel hebdomadaire pour le chef de pôle : chaque dimanche, compléter les EDT
 * de la semaine à venir (lun–sam). Une notification par semaine cible.
 */
export function ensureChefSundayEdtReminder(now: Date = new Date()): void {
  if (now.getDay() !== 0) return;

  const weekStart = getUpcomingWeekStartFromSunday(now);
  const lastReminded = loadReminderWeek();
  if (lastReminded === weekStart) return;

  const total = listDigitalGroupes().length;
  const summary = getEdtWeekSummary(weekStart, total);

  if (summary.isWeekComplete) {
    saveReminderWeek(weekStart);
    return;
  }

  const { label } = getWeekRange(new Date(`${weekStart}T12:00:00`));
  const missing =
    summary.missingCount > 0
      ? ` ${summary.missingCount} classe(s) sans fichier.`
      : '';
  const drafts =
    summary.draftCount > 0
      ? ` ${summary.draftCount} brouillon(s) à publier.`
      : '';

  pushNotification({
    id: `chef-edt-sunday-${weekStart}`,
    title: 'Rappel — emplois du temps',
    message: `Chaque dimanche : importez et publiez les EDT du pôle pour la semaine ${label}.${missing}${drafts}`,
    roles: ['chefpole'],
    linkTo: '/chefpole/edt',
  });

  saveReminderWeek(weekStart);
}
