/** Comptes stagiaire de test — notifications liées à students/stag-XXX */

export interface StagiaireLoginProfile {
  email: string;
  password: string;
  stagiaireId: string;
  displayName: string;
  groupeId: string;
  filiereId: string;
  poleId: string;
}

/**
 * Compte test principal — stag-005 Omar Benali (Digital-groupe1).
 * Exclu : stag-002, stag-003, stag-004 (Aya Oulad Ahmidou, Zahira, Aya El Ouhabi).
 */
export const STAGIAIRE_TEST_DEFAULT: StagiaireLoginProfile = {
  email: 'omar.test@cmc.ma',
  password: 'demo123',
  stagiaireId: 'stag-005',
  displayName: 'Omar Benali',
  groupeId: 'grp-fil-digital-dev-1',
  filiereId: 'fil-digital-dev',
  poleId: 'pole-digital',
};

/** Lié à students/stag-001 (Youssef — démo historique) */
export const STAGIAIRE_TEST_YOUSSEF: StagiaireLoginProfile = {
  email: 'youssef.elamrani@cmc.ma',
  password: 'demo123',
  stagiaireId: 'stag-001',
  displayName: 'Youssef El Amrani',
  groupeId: 'grp-digital-1',
  filiereId: 'fil-digital-dev',
  poleId: 'pole-digital',
};

export const STAGIAIRE_LOGIN_PROFILES: StagiaireLoginProfile[] = [
  STAGIAIRE_TEST_DEFAULT,
  STAGIAIRE_TEST_YOUSSEF,
];

export function findStagiaireLogin(
  email: string,
  password: string
): StagiaireLoginProfile | null {
  const e = email.trim().toLowerCase();
  const p = password.trim();
  return (
    STAGIAIRE_LOGIN_PROFILES.find(
      (a) => a.email.toLowerCase() === e && a.password === p
    ) ?? null
  );
}

export function findStagiaireLoginByEmail(email: string): StagiaireLoginProfile | null {
  const e = email.trim().toLowerCase();
  return STAGIAIRE_LOGIN_PROFILES.find((a) => a.email.toLowerCase() === e) ?? null;
}
