import { loadJson, saveJson, reviveDates } from './demoStorage';

import type { Role } from '@/types';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
  roles?: Role[];
  /** Lien interne au clic (ex. /chefpole/edt) */
  linkTo?: string;
}

export function filterNotificationsForRole(
  items: AppNotification[],
  role: Role | undefined
): AppNotification[] {
  if (!role) return items;
  return items.filter((n) => !n.roles?.length || n.roles.includes(role));
}

const KEY = 'cmc-notifications';

const SEED: AppNotification[] = [
  {
    id: 'seed-1',
    title: 'Nouvelle note',
    message: 'Une note a été publiée pour le module Développement Web',
    read: false,
    createdAt: new Date(),
    roles: ['stagiaire'],
  },
  {
    id: 'seed-2',
    title: 'Demande mise à jour',
    message: 'Votre demande administratif est en cours de traitement',
    read: false,
    createdAt: new Date(Date.now() - 3600000),
    roles: ['stagiaire'],
  },
];

export function loadNotifications(): AppNotification[] {
  const items = reviveDates(loadJson<AppNotification>(KEY), ['createdAt']);
  return items.length > 0 ? items : [...SEED];
}

export function saveNotifications(items: AppNotification[]): void {
  saveJson(KEY, items);
  window.dispatchEvent(new Event('cmc-notifications-updated'));
}

export function pushNotification(
  n: Omit<AppNotification, 'id' | 'read' | 'createdAt'> & { id?: string }
): void {
  const items = loadNotifications();
  const entry: AppNotification = {
    id: n.id ?? `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: n.title,
    message: n.message,
    read: false,
    createdAt: new Date(),
    roles: n.roles,
    linkTo: n.linkTo,
  };
  saveNotifications([entry, ...items].slice(0, 50));
}

export function notifyEdtPublished(weekLabel: string, groupeCodes: string[]): void {
  const count = groupeCodes.length;
  if (count === 0) return;

  const classLabel =
    count === 1 ? groupeCodes[0] : groupeCodes.slice(0, 4).join(', ') + (count > 4 ? '…' : '');

  pushNotification({
    title: 'Emploi du temps publié',
    message:
      count === 1
        ? `L'EDT de ${classLabel} pour la semaine ${weekLabel} est disponible.`
        : `Les EDT (${classLabel}) pour la semaine ${weekLabel} sont disponibles.`,
    roles: ['stagiaire'],
    linkTo: '/stagiaire/edt',
  });

  pushNotification({
    title: 'Emploi du temps publié',
    message:
      count === 1
        ? `EDT ${classLabel} publié — semaine ${weekLabel}.`
        : `${count} EDT publiés pour la semaine ${weekLabel}.`,
    roles: ['formateur'],
    linkTo: '/formateur/edt',
  });
}
