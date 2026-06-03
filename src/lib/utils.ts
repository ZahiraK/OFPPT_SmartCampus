import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date, locale = 'fr-FR'): string {
  return date.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortDate(date: Date): string {
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

export function getWeekRange(base: Date): { start: Date; end: Date; label: string } {
  const d = new Date(base);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const start = new Date(d);
  start.setDate(d.getDate() + diff);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 5);
  const label = `${formatShortDate(start)} – ${formatShortDate(end)}`;
  return { start, end, label };
}

export function appreciationFromNote(value: number): string {
  if (value >= 16) return 'excellent';
  if (value >= 14) return 'tresBien';
  if (value >= 12) return 'bien';
  if (value >= 10) return 'passable';
  return 'insuffisant';
}

export function generateCode4(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}
