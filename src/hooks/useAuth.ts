import { useEffect, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth, isDemoMode } from '@/lib/firebase';
import { DEMO_CREDENTIALS } from '@/lib/constants';
import { resolveFirestoreUser } from '@/lib/authProfiles';
import { findStagiaireLogin } from '@/lib/stagiaireAccounts';
import { useAuthStore, buildDemoUser, buildStagiaireUser } from '@/store/authStore';
import type { Role, User } from '@/types';

const ROLES = Object.keys(DEMO_CREDENTIALS) as Role[];

function resolveDemoRole(email: string, password: string): Role | null {
  const e = email.trim().toLowerCase();
  const p = password.trim();
  if (findStagiaireLogin(email, password)) return 'stagiaire';
  for (const role of ROLES) {
    const d = DEMO_CREDENTIALS[role];
    if (d.email.toLowerCase() === e && d.password === p) return role;
  }
  return null;
}

export function useAuth() {
  const { user, loading, setUser, setLoading, logout: storeLogout } = useAuthStore();

  useEffect(() => {
    if (isDemoMode) {
      const stored = useAuthStore.getState().user;
      setLoading(false);
      if (stored) setUser(stored);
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
        setUser(profile);
      } catch {
        setUser({
          uid: fbUser.uid,
          email: fbUser.email ?? '',
          displayName: 'Utilisateur',
          role: 'stagiaire',
        });
      }
      setLoading(false);
    });
    return () => unsub();
  }, [setUser, setLoading]);

  const login = useCallback(
    async (email: string, password: string, role: Role) => {
      if (isDemoMode) {
        const stagiaire = findStagiaireLogin(email, password);
        if (stagiaire) {
          setUser(buildStagiaireUser(stagiaire));
          return { success: true, role: 'stagiaire', roleAdjusted: role !== 'stagiaire' };
        }
        const matched = resolveDemoRole(email, password);
        if (!matched) return { success: false, error: 'Identifiants incorrects' };
        setUser(buildDemoUser(matched));
        return { success: true, role: matched, roleAdjusted: matched !== role };
      }
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const profile = await resolveFirestoreUser(cred.user.uid, cred.user.email, role);
        setUser(profile);
        return {
          success: true,
          role: profile.role,
          roleAdjusted: profile.role !== role,
        };
      } catch {
        return { success: false, error: 'Échec de connexion — vérifiez email/mot de passe dans Firebase Auth' };
      }
    },
    [setUser]
  );

  const logout = useCallback(async () => {
    if (!isDemoMode) await signOut(auth);
    storeLogout();
  }, [storeLogout]);

  return { user, loading, login, logout, isAuthenticated: !!user };
}
