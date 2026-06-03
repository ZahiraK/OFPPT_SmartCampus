import { useEffect, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, isDemoMode } from '@/lib/firebase';
import { DEMO_CREDENTIALS } from '@/lib/constants';
import { useAuthStore, buildDemoUser } from '@/store/authStore';
import type { Role, User } from '@/types';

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
        });
      }
    });
    return () => unsub();
  }, [setUser, setLoading]);

  const login = useCallback(
    async (email: string, password: string, role: Role) => {
      if (isDemoMode) {
        const demo = DEMO_CREDENTIALS[role];
        if (email === demo.email && password === demo.password) {
          setUser(buildDemoUser(role));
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
    [setUser]
  );

  const logout = useCallback(async () => {
    if (!isDemoMode) await signOut(auth);
    storeLogout();
  }, [storeLogout]);

  return { user, loading, login, logout, isAuthenticated: !!user };
}
