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

      if (isDemoMode) {
        const stagiaire = findStagiaireLogin(email, password);
        if (stagiaire) {
          setUser(buildStagiaireUser(stagiaire, est));
          return { success: true, role: 'stagiaire', roleAdjusted: role !== 'stagiaire' };
        }
        const creds = getDemoCredentials(est);
        const demo = creds[role as keyof typeof creds];
        if (demo && email === demo.email && password === demo.password) {
          setUser(buildDemoUser(role, est));
          return { success: true, role, roleAdjusted: false };
        }
        const matched = resolveDemoRole(email, password, est);
        if (!matched) return { success: false, error: 'Identifiants incorrects' };
        setUser(buildDemoUser(matched, est));
        return { success: true, role: matched, roleAdjusted: matched !== role };
      }
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const profile = await resolveFirestoreUser(cred.user.uid, cred.user.email, role);
        setUser({ ...profile, establishmentId: profile.establishmentId ?? est });
        return {
          success: true,
          role: profile.role,
          roleAdjusted: profile.role !== role,
        };
      } catch {
        return {
          success: false,
          error: 'Échec de connexion — vérifiez email/mot de passe dans Firebase Auth',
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
