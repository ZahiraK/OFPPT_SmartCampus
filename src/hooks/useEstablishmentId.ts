import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useEstablishmentStore } from '@/store/establishmentStore';
import { applyEstablishmentTheme } from '@/lib/establishments';
import { getChartAccentColor, getChartPrimaryColor } from '@/lib/themeColors';
import type { EstablishmentId } from '@/types';

export function useEstablishmentId(): EstablishmentId {
  const userEst = useAuthStore((s) => s.user?.establishmentId);
  const storeEst = useEstablishmentStore((s) => s.establishmentId);
  /** L’espace choisi sur l’accueil prime (évite un ancien compte CMC en cache avec palette teal) */
  return storeEst ?? userEst ?? 'cmc';
}

/** Applique la palette (CMC ou OFPPT) dès qu’un utilisateur est connecté */
export function useEstablishmentThemeSync() {
  const establishmentId = useEstablishmentId();

  useEffect(() => {
    applyEstablishmentTheme(establishmentId);
  }, [establishmentId]);
}

export function useThemeChartColors() {
  const id = useEstablishmentId();
  return {
    primary: getChartPrimaryColor(id),
    accent: getChartAccentColor(id),
  };
}
