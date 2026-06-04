import { isDemoMode } from '@/lib/firebase';

/** Id canonique utilisé dans EDT, affectations et données démo */
export const CANONICAL_FORMATEUR_DEMO_ID = 'form-001';

const UID_ALIASES: Record<string, string> = {
  'cmc-formateur-001': CANONICAL_FORMATEUR_DEMO_ID,
  'ofppt-formateur-001': 'form-ofppt-001',
};

const EMAIL_ALIASES: Record<string, string> = {
  'karim.bennani@cmc.ma': CANONICAL_FORMATEUR_DEMO_ID,
  'samira.bennis@cmc.ma': 'form-004',
};

/** Lie le compte démo (`cmc-formateur-001`) aux données `form-001`. */
export function resolveFormateurAppId(uid: string, email?: string): string {
  if (email) {
    const byEmail = EMAIL_ALIASES[email.toLowerCase()];
    if (byEmail) return byEmail;
  }
  if (UID_ALIASES[uid]) return UID_ALIASES[uid];
  if (uid.endsWith('-formateur-001') && uid.startsWith('cmc-')) {
    return CANONICAL_FORMATEUR_DEMO_ID;
  }
  return uid;
}

export function isFormateurDemoAccount(uid?: string, email?: string): boolean {
  if (!isDemoMode || !uid) return false;
  const canonical = resolveFormateurAppId(uid, email);
  if (canonical === CANONICAL_FORMATEUR_DEMO_ID) return true;
  if (email && EMAIL_ALIASES[email.toLowerCase()]) return true;
  return false;
}
