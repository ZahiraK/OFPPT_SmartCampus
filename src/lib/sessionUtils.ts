import type { Session } from '@/types';

export function sessionLabel(s: Session): string {
  const date = s.dateTime instanceof Date ? s.dateTime : new Date(s.dateTime);
  const day = date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const time = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return `${s.moduleName ?? s.moduleId} — ${day} ${time} (${s.salle})`;
}
