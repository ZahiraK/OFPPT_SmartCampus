import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Role, User } from '@/types';

interface AuthState {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      loading: true,
      setUser: (user) => set({ user, loading: false }),
      setLoading: (loading) => set({ loading }),
      logout: () => set({ user: null, loading: false }),
    }),
    { name: 'cmc-auth' }
  )
);

export function buildDemoUser(role: Role): User {
  const creds = {
    stagiaire: {
      uid: 'stag-004',
      email: 'youssef.elamrani@cmc.ma',
      displayName: 'Youssef El Amrani',
      cef: '2005122400210',
      groupeId: 'grp-digital-1',
      filiereId: 'fil-digital-dev',
      filiereLabel: 'Développement Digital',
      poleId: 'pole-digital',
      anneeFormation: 2 as const,
    },
    formateur: {
      uid: 'form-001',
      email: 'karim.bennani@cmc.ma',
      displayName: 'Karim Bennani',
      poleId: 'pole-digital',
    },
    admin: {
      uid: 'admin-001',
      email: 'admin@cmc.ma',
      displayName: 'Admin CMC',
    },
    chefpole: {
      uid: 'chef-001',
      email: 'chef.digital@cmc.ma',
      displayName: 'Chef Pôle Digital',
      poleId: 'pole-digital',
    },
    gestionnaire: {
      uid: 'gest-001',
      email: 'gestionnaire@cmc.ma',
      displayName: 'Gestionnaire CMC',
    },
  }[role];

  return { ...creds, role };
}
