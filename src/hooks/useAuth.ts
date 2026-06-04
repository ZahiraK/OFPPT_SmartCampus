import { useEffect, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth, isDemoMode } from '@/lib/firebase';
import { getDemoCredentials } from '@/lib/constants';
import { resolveFirestoreUser } from '@/lib/authProfiles';
import { findStagiaireLogin } from '@/lib/stagiaireAccounts';
import { useAuthStore, buildDemoUser, buildStagiaireUser } from '@/store/authStore';
import { applyEstablishmentTheme } from '@/lib/establishments';
import { useEstablishmentStore } from '@/store/establishmentStore';
import type { EstablishmentId, Role } from '@/types';

function resolveDemoRole(
  email: string,
  password: string,
  establishmentId: EstablishmentId
): Role | null {
  const e = email.trim().toLowerCase();
  const p = password.trim();
  if (findStagiaireLogin(email, password)) return 'stagiaire';
  const creds = getDemoCredentials(establishmentId);
  for (const role of Object.keys(creds) as Role[]) {
    const d = creds[role as keyof typeof creds];
    if (d && d.email.toLowerCase() === e && d.password === p) return role;
  }
  return null;
}

type DemoLoginResult = {
  user: ReturnType<typeof buildDemoUser> | ReturnType<typeof buildStagiaireUser>;
  role: Role;
  roleAdjusted: boolean;
};

function attemptDemoLogin(
  email: string,
  password: string,
  selectedRole: Role,
  establishmentId: EstablishmentId
): DemoLoginResult | null {
  const stagiaire = findStagiaireLogin(email, password);
  if (stagiaire) {
    return {
      user: buildStagiaireUser(stagiaire, establishmentId),
      role: 'stagiaire',
      roleAdjusted: selectedRole !== 'stagiaire',
    };
  }

  const creds = getDemoCredentials(establishmentId);
  const demo = creds[selectedRole as keyof typeof creds];
  const e = email.trim().toLowerCase();
  const p = password.trim();
  if (demo && demo.email.toLowerCase() === e && demo.password === p) {
    return {
      user: buildDemoUser(selectedRole, establishmentId),
      role: selectedRole,
      roleAdjusted: false,
    };
  }

  const matched = resolveDemoRole(email, password, establishmentId);
  if (!matched) return null;
  return {
    user: buildDemoUser(matched, establishmentId),
    role: matched,
    roleAdjusted: matched !== selectedRole,
  };
}

export function useAuth() {
  const { user, loading, setUser, setLoading, logout: storeLogout } = useAuthStore();
  const establishmentId = useEstablishmentStore((s) => s.establishmentId);

  useEffect(() => {
    if (isDemoMode) {
      const stored = useAuthStore.getState().user;
      setLoading(false);
      if (stored) {
        const est = establishmentId ?? stored.establishmentId ?? 'cmc';
        applyEstablishmentTheme(est);
        setUser(
          stored.establishmentId
            ? stored
            : { ...stored, establishmentId: est }
        );
      }
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const profile = await resolveFirestoreUser(fbUser.uid, fbUser.email);
        setUser({
          ...profile,
          establishmentId: profile.establishmentId ?? establishmentId ?? 'cmc',
        });
      } catch {
        setUser({
          uid: fbUser.uid,
          email: fbUser.email ?? '',
          displayName: 'Utilisateur',
          role: 'stagiaire',
          establishmentId: establishmentId ?? 'cmc',
        });
      }
      setLoading(false);
    });
    return () => unsub();
  }, [setUser, setLoading, establishmentId]);

  const login = useCallback(
    async (email: string, password: string, role: Role) => {
      const est: EstablishmentId = establishmentId ?? 'cmc';

      const demoLogin = attemptDemoLogin(email, password, role, est);
      if (isDemoMode) {
        if (!demoLogin) return { success: false, error: 'Identifiants incorrects' };
        applyEstablishmentTheme(est);
        setUser(demoLogin.user);
        return {
          success: true,
          role: demoLogin.role,
          roleAdjusted: demoLogin.roleAdjusted,
        };
      }

      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const profile = await resolveFirestoreUser(cred.user.uid, cred.user.email, role);
        applyEstablishmentTheme(profile.establishmentId ?? est);
        setUser({ ...profile, establishmentId: profile.establishmentId ?? est });
        return {
          success: true,
          role: profile.role,
          roleAdjusted: profile.role !== role,
        };
      } catch {
        if (demoLogin) {
          applyEstablishmentTheme(est);
          setUser(demoLogin.user);
          return {
            success: true,
            role: demoLogin.role,
            roleAdjusted: demoLogin.roleAdjusted,
          };
        }
        return {
          success: false,
          error:
            'Identifiants incorrects. Compte démo CMC : chef.digital@cmc.ma / demo123 (ou créez le compte dans Firebase Auth).',
        };
      }
    },
    [setUser, establishmentId]
  );

  const logout = useCallback(async () => {
    if (!isDemoMode) await signOut(auth);
    storeLogout();
  }, [storeLogout]);

  return { user, loading, login, logout, isAuthenticated: !!user };
}
