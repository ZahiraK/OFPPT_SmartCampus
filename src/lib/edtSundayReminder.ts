import type { EstablishmentId } from '@/types';
import {
  edtSundayReminderStorageKey,
  getEdtManagerBasePath,
  getEdtManagerRole,
  resolveEdtEstablishmentId,
} from './edtEstablishment';
import { listEdtGroupes } from './edtCatalogScope';
import { getEdtWeekSummary, weekStartIso } from './edtScheduleService';
import { pushNotification } from './notificationStore';
import { getWeekRange } from './utils';

function loadReminderWeek(establishmentId: EstablishmentId): string | null {
  try {
    return localStorage.getItem(edtSundayReminderStorageKey(establishmentId));
  } catch {
    return null;
  }
}

function saveReminderWeek(establishmentId: EstablishmentId, weekStart: string): void {
  localStorage.setItem(edtSundayReminderStorageKey(establishmentId), weekStart);
}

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
 * Rappel hebdomadaire EDT : dimanche, compléter les EDT de la semaine à venir.
 * CMC → chef de pôle ; OFPPT → gestionnaire.
 */
export function ensureEdtSundayReminder(
  establishmentId?: EstablishmentId,
  now: Date = new Date()
): void {
  const est = resolveEdtEstablishmentId(establishmentId);
  if (now.getDay() !== 0) return;

  const weekStart = getUpcomingWeekStartFromSunday(now);
  if (loadReminderWeek(est) === weekStart) return;

  const total = listEdtGroupes(est).length;
  const summary = getEdtWeekSummary(weekStart, total);

  if (summary.isWeekComplete) {
    saveReminderWeek(est, weekStart);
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

  const managerRole = getEdtManagerRole(est);
  const basePath = getEdtManagerBasePath(est);
  const poleLabel = est === 'ofppt' ? 'du centre' : 'du pôle';

  pushNotification({
    id: `${est}-edt-sunday-${weekStart}`,
    title: 'Rappel — emplois du temps',
    message: `Chaque dimanche : importez et publiez les EDT ${poleLabel} pour la semaine ${label}.${missing}${drafts}`,
    roles: [managerRole],
    linkTo: `${basePath}/edt`,
  });

  saveReminderWeek(est, weekStart);
}

/** @deprecated Utiliser ensureEdtSundayReminder */
export function ensureChefSundayEdtReminder(now: Date = new Date()): void {
  ensureEdtSundayReminder('cmc', now);
}
