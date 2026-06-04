import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { DEMO_CREDENTIALS } from '@/lib/constants';
import { findStagiaireLoginByEmail } from '@/lib/stagiaireAccounts';
import type { Role, User } from '@/types';

/** Profils connus par email (Firebase Auth sans doc users/ encore) */
export function getKnownProfile(email: string, selectedRole?: Role): Omit<User, 'uid'> {
  const e = email.trim().toLowerCase();
  const stagiaire = findStagiaireLoginByEmail(email);
  if (stagiaire) {
    return {
      email: stagiaire.email,
      displayName: stagiaire.displayName,
      role: 'stagiaire',
      establishmentId: 'cmc',
      stagiaireId: stagiaire.stagiaireId,
      groupeId: stagiaire.groupeId,
      filiereId: stagiaire.filiereId,
      poleId: stagiaire.poleId,
    };
  }
  for (const role of Object.keys(DEMO_CREDENTIALS) as Role[]) {
    const cred = DEMO_CREDENTIALS[role];
    if (cred.email.toLowerCase() === e) {
      return {
        email: cred.email,
        displayName: cred.name,
        role,
        establishmentId: 'cmc',
        stagiaireId: role === 'stagiaire' && e === 'youssef.elamrani@cmc.ma' ? 'stag-001' : undefined,
        poleId: role === 'formateur' || role === 'chefpole' ? 'pole-digital' : undefined,
      };
    }
  }
  return {
    email,
    displayName: email.split('@')[0] ?? 'Utilisateur',
    role: selectedRole ?? 'stagiaire',
    establishmentId: 'cmc',
  };
}

/** Charge ou crée users/{uid} dans Firestore */
export async function resolveFirestoreUser(
  uid: string,
  email: string | null,
  selectedRole?: Role
): Promise<User> {
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    const data = snap.data() as User;
    return { ...data, uid };
  }

  const profile = getKnownProfile(email ?? '', selectedRole);
  const user: User = { uid, ...profile };
  await setDoc(ref, user, { merge: true });
  return user;
}
