import { collection, getDocs, query, where } from 'firebase/firestore';
import { COLLECTIONS } from '@/lib/constants';
import { getDemoGroupesForPole, getDemoStagiaires } from '@/lib/demoData';
import { expandDemoGroupeIds } from '@/lib/demoGroupeAliases';
import { db, isDemoMode } from '@/lib/firebase';
import type { Groupe, StagiaireRef, User } from '@/types';

function splitDisplayName(displayName: string): { nom: string; prenom: string } {
  const parts = displayName.trim().split(/\s+/);
  if (parts.length < 2) {
    return { nom: displayName.toUpperCase(), prenom: '' };
  }
  const prenom = parts.pop() ?? '';
  const nom = parts.join(' ').toUpperCase();
  return { nom, prenom: prenom.toUpperCase() };
}

export function userToStagiaireRef(user: User): StagiaireRef {
  const { nom, prenom } = splitDisplayName(user.displayName);
  return {
    id: user.uid,
    cef: user.cef ?? user.uid,
    nom,
    prenom,
    name: user.displayName,
    groupeId: user.groupeId ?? '',
    poleId: user.poleId ?? '',
    anneeFormation: user.anneeFormation ?? 2,
  };
}

export async function fetchGroupesForPole(poleId: string): Promise<Groupe[]> {
  if (isDemoMode) {
    return getDemoGroupesForPole(poleId);
  }
  const q = query(collection(db, COLLECTIONS.groupes), where('poleId', '==', poleId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as Groupe)
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

/** Même ordre que la liste OFPPT / fichier Etat (nom, prénom) */
export function sortStagiairesLikeEtat(a: StagiaireRef, b: StagiaireRef): number {
  const byNom = `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, 'fr');
  if (byNom !== 0) return byNom;
  return a.cef.localeCompare(b.cef);
}

export async function fetchStagiairesByGroupe(groupeId: string): Promise<StagiaireRef[]> {
  if (isDemoMode) {
    const ids = new Set(expandDemoGroupeIds(groupeId));
    return getDemoStagiaires()
      .filter((s) => ids.has(s.groupeId))
      .sort(sortStagiairesLikeEtat);
  }
  const q = query(
    collection(db, COLLECTIONS.users),
    where('role', '==', 'stagiaire'),
    where('groupeId', '==', groupeId)
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => userToStagiaireRef({ uid: d.id, ...d.data() } as User))
    .sort(sortStagiairesLikeEtat);
}
