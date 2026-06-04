import { useEffect } from 'react';
import { ensureEdtSundayReminder } from '@/lib/edtSundayReminder';
import { useEstablishmentId } from '@/hooks/useEstablishmentId';
import type { Role } from '@/types';

/** Rappel dimanche EDT pour le rôle gestionnaire d’EDT de l’établissement courant */
export function useEdtSundayReminder(role: Role) {
  const establishmentId = useEstablishmentId();

  useEffect(() => {
    const enabled =
      (establishmentId === 'cmc' && role === 'chefpole') ||
      (establishmentId === 'ofppt' && role === 'gestionnaire');
    if (!enabled) return;
    ensureEdtSundayReminder(establishmentId);
  }, [role, establishmentId]);
}
