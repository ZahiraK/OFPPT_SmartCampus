import { useEffect, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, isDemoMode } from '@/lib/firebase';
import { getDemoCredentials } from '@/lib/constants';
import { useAuthStore, buildDemoUser } from '@/store/authStore';
import { applyEstablishmentTheme } from '@/lib/establishments';
import { useEstablishmentStore } from '@/store/establishmentStore';
import type { EstablishmentId, Role, User } from '@/types';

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
        return;
      }
      const snap = await getDoc(doc(db, 'users', fbUser.uid));
      if (snap.exists()) {
        setUser(snap.data() as User);
      } else {
        setUser({
          uid: fbUser.uid,
          email: fbUser.email ?? '',
          displayName: fbUser.displayName ?? 'Utilisateur',
          role: 'stagiaire',
          establishmentId: establishmentId ?? 'cmc',
        });
      }
    });
    return () => unsub();
  }, [setUser, setLoading, establishmentId]);

  const login = useCallback(
    async (email: string, password: string, role: Role) => {
      const est: EstablishmentId = establishmentId ?? 'cmc';

      if (isDemoMode) {
        const creds = getDemoCredentials(est);
        const demo = creds[role as keyof typeof creds];
        if (demo && email === demo.email && password === demo.password) {
          setUser(buildDemoUser(role, est));
          return { success: true };
        }
        return { success: false, error: 'Identifiants incorrects' };
      }
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const snap = await getDoc(doc(db, 'users', cred.user.uid));
        if (snap.exists()) {
          setUser(snap.data() as User);
        }
        return { success: true };
      } catch {
        return { success: false, error: 'Échec de connexion' };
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
