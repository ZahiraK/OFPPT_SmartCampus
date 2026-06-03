import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { EstablishmentId } from '@/types';
import { applyEstablishmentTheme } from '@/lib/establishments';
import { resetPrimaryPalette } from '@/lib/themeColors';

interface EstablishmentState {
  establishmentId: EstablishmentId | null;
  setEstablishment: (id: EstablishmentId) => void;
  clearEstablishment: () => void;
}

export const useEstablishmentStore = create<EstablishmentState>()(
  persist(
    (set) => ({
      establishmentId: null,
      setEstablishment: (id) => {
        applyEstablishmentTheme(id);
        set({ establishmentId: id });
      },
      clearEstablishment: () => {
        resetPrimaryPalette();
        set({ establishmentId: null });
      },
    }),
    {
      name: 'cmc-establishment',
      onRehydrateStorage: () => (state) => {
        if (state?.establishmentId) applyEstablishmentTheme(state.establishmentId);
      },
    }
  )
);
