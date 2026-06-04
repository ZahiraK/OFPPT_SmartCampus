import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { StagiaireLoginProfile } from '@/lib/stagiaireAccounts';
import type { EstablishmentId, Role, User } from '@/types';
import { getDemoCredentials } from '@/lib/constants';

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

export function buildStagiaireUser(
  profile: StagiaireLoginProfile,
  establishmentId: EstablishmentId
): User {
  return {
    uid: profile.stagiaireId,
    stagiaireId: profile.stagiaireId,
    role: 'stagiaire',
    email: profile.email,
    displayName: profile.displayName,
    establishmentId,
    groupeId: profile.groupeId,
    filiereId: profile.filiereId,
    poleId: profile.poleId,
  };
}

export function buildDemoUser(role: Role, establishmentId: EstablishmentId): User {
  const creds = getDemoCredentials(establishmentId);
  const demo = creds[role as keyof typeof creds];
  if (!demo) {
    throw new Error(`Rôle ${role} non disponible pour ${establishmentId}`);
  }

  const base = {
    uid: `${establishmentId}-${role}-001`,
    email: demo.email,
    displayName: demo.name,
    role,
    establishmentId,
  };

  if (role === 'stagiaire') {
    return {
      ...base,
      cef: establishmentId === 'cmc' ? '2005122400210' : '2004081300375',
      groupeId: establishmentId === 'cmc' ? 'grp-digital-1' : 'grp-ofppt-dev-1',
      filiereId: establishmentId === 'cmc' ? 'fil-digital-dev' : 'fil-ofppt-dev',
      filiereLabel: 'Développement Digital',
      poleId: establishmentId === 'cmc' ? 'pole-digital' : undefined,
      anneeFormation: 2 as const,
    };
  }

  if (role === 'formateur' || role === 'chefpole') {
    return {
      ...base,
      poleId: establishmentId === 'cmc' ? 'pole-digital' : undefined,
    };
  }

  return base;
}
