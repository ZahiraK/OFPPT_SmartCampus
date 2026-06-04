import { useEffect } from 'react';
import { ensureChefSundayEdtReminder } from '@/lib/chefEdtReminder';

/** Déclenche le rappel dimanche EDT à chaque session chef de pôle */
export function useChefSundayEdtReminder(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    ensureChefSundayEdtReminder();
  }, [enabled]);
}
