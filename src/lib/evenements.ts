import type { Evenement } from '@/types';

const POLE_LABELS: Record<string, string> = {
  'pole-digital': 'Pôle Digital',
};

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function poleLabel(poleId: string | undefined): string {
  if (!poleId) return 'Tout le campus';
  return POLE_LABELS[poleId] ?? poleId;
}

export function isUpcomingEvenement(e: Evenement, ref = new Date()): boolean {
  const eventDay = startOfDay(e.date);
  const today = startOfDay(ref);
  return eventDay.getTime() >= today.getTime();
}

export function evenementVisibleForPole(
  e: Evenement,
  poleId: string | undefined
): boolean {
  if (!e.poleId) return true;
  if (!poleId) return true;
  return e.poleId === poleId;
}

export function filterUpcomingEvenements(
  events: Evenement[],
  options?: { poleId?: string; ref?: Date }
): Evenement[] {
  const ref = options?.ref ?? new Date();
  return events
    .filter(
      (e) =>
        isUpcomingEvenement(e, ref) &&
        evenementVisibleForPole(e, options?.poleId)
    )
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

export function formatEvenementDateLong(date: Date): string {
  return new Date(date).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatEvenementTime(date: Date): string {
  const d = new Date(date);
  if (d.getHours() === 0 && d.getMinutes() === 0) return '';
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export function evenementRelativeLabel(date: Date, ref = new Date()): string {
  const eventDay = startOfDay(date);
  const today = startOfDay(ref);
  const diffDays = Math.round(
    (eventDay.getTime() - today.getTime()) / 86400000
  );
  if (diffDays === 0) return "Aujourd'hui";
  if (diffDays === 1) return 'Demain';
  if (diffDays > 1 && diffDays <= 30) return `Dans ${diffDays} jours`;
  return formatEvenementDateLong(date);
}
