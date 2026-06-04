import { DEMO_GROUPE_ID, DEMO_MODULE } from '@/lib/constants';
import { isFormateurDemoAccount } from '@/lib/formateurIdentity';
import type { Session } from '@/types';

export { isFormateurDemoAccount };

/** Séances fictives du jour pour tests (présence, EDT) */
export function getFormateurFakeTodaySessions(
  formateurId: string,
  formateurName = 'Karim Bennani'
): Session[] {
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const slots: { hour: number; minute: number; module: string; salle: string; type: Session['type'] }[] = [
    { hour: 8, minute: 30, module: 'Développer en front-end', salle: 'SM4', type: 'présentiel' },
    { hour: 11, minute: 10, module: DEMO_MODULE.name, salle: 'Salle B — en ligne', type: 'online' },
    { hour: 14, minute: 0, module: 'PIE 2 FORMATION QALIFIANTE', salle: 'Salle de cours 2', type: 'présentiel' },
  ];

  return slots.map((slot, i) => buildFakeSessionSlot(base, slot, i, formateurId, formateurName));
}

function buildFakeSessionSlot(
  base: Date,
  slot: { hour: number; minute: number; module: string; salle: string; type: Session['type'] },
  i: number,
  formateurId: string,
  formateurName: string
): Session {
  const dt = new Date(base);
  dt.setHours(slot.hour, slot.minute, 0, 0);
  return {
    id: `fake-today-${dt.toISOString().slice(0, 10)}-${i}`,
    moduleId: DEMO_MODULE.id,
    moduleName: slot.module,
    formateurId,
    formateurName,
    groupeId: DEMO_GROUPE_ID,
    groupeName: 'Groupe Digital 1',
    salle: slot.salle,
    dateTime: dt,
    duration: 2,
    type: slot.type,
    poleId: 'pole-digital',
  };
}

export function findFakeTodaySessionById(sessionId: string): Session | null {
  if (!sessionId.startsWith('fake-today-')) return null;
  const all = getFormateurFakeTodaySessions('form-001');
  return all.find((s) => s.id === sessionId) ?? null;
}
