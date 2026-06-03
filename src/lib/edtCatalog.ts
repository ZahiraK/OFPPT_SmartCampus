import type { DigitalFiliereCode } from '@/types';

export interface DigitalFiliereDef {
  code: DigitalFiliereCode;
  label: string;
  filiereId: string;
}

export interface DigitalGroupeDef {
  code: string;
  name: string;
  filiereCode: DigitalFiliereCode;
  groupeId: string;
  annee?: '1' | '2';
}

export const DIGITAL_POLE_ID = 'pole-digital';

export const DIGITAL_FILIERES: DigitalFiliereDef[] = [
  { code: 'ID', label: 'Infographie Digital', filiereId: 'fil-digital-id' },
  { code: 'DEV', label: 'Développement Digital', filiereId: 'fil-digital-dev' },
  { code: 'DD', label: 'Digital Design', filiereId: 'fil-digital-dd' },
];

/** Groupes / classes du pôle Digital (codes utilisés dans le CSV) */
export const DIGITAL_GROUPES: DigitalGroupeDef[] = [
  { code: 'DEVWFS201', name: 'DEV WFS 201', filiereCode: 'DEV', groupeId: 'grp-dev-201', annee: '1' },
  { code: 'DEVWFS202', name: 'DEV WFS 202', filiereCode: 'DEV', groupeId: 'grp-digital-1', annee: '2' },
  { code: 'DEVWFS203', name: 'DEV WFS 203', filiereCode: 'DEV', groupeId: 'grp-dev-203', annee: '2' },
  { code: 'IDG101', name: 'ID Groupe 101', filiereCode: 'ID', groupeId: 'grp-id-101', annee: '1' },
  { code: 'IDG102', name: 'ID Groupe 102', filiereCode: 'ID', groupeId: 'grp-id-102', annee: '2' },
  { code: 'DDG201', name: 'DD Groupe 201', filiereCode: 'DD', groupeId: 'grp-dd-201', annee: '1' },
  { code: 'DDG202', name: 'DD Groupe 202', filiereCode: 'DD', groupeId: 'grp-dd-202', annee: '2' },
];

export const DEMO_FORMATEURS = [
  { id: 'form-001', name: 'Karim Bennani', email: 'karim.bennani@cmc.ma' },
  { id: 'form-002', name: 'Fatima Zahra', email: 'fatima.zahra@cmc.ma' },
  { id: 'form-003', name: 'Ahmed Tazi', email: 'ahmed.tazi@cmc.ma' },
  { id: 'form-004', name: 'Jihad Janjary', email: 'jihad.janjary@cmc.ma' },
  { id: 'form-005', name: 'Driss Ech-Chouyakh', email: 'driss.ech-chouyakh@cmc.ma' },
] as const;

export function getFiliereByCode(code: string): DigitalFiliereDef | undefined {
  const c = code.trim().toUpperCase() as DigitalFiliereCode;
  return DIGITAL_FILIERES.find((f) => f.code === c);
}

export function getGroupeByCode(code: string): DigitalGroupeDef | undefined {
  const key = code.trim().toUpperCase();
  return DIGITAL_GROUPES.find((g) => g.code.toUpperCase() === key);
}

export function groupesForFiliere(code: DigitalFiliereCode): DigitalGroupeDef[] {
  return DIGITAL_GROUPES.filter((g) => g.filiereCode === code);
}

export function normalizePersonKey(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]/g, '');
}

export function resolveFormateurId(nameOrEmail: string): string | undefined {
  const key = normalizePersonKey(nameOrEmail);
  const hit = DEMO_FORMATEURS.find(
    (f) =>
      normalizePersonKey(f.name) === key ||
      normalizePersonKey(f.email) === key ||
      normalizePersonKey(f.name).includes(key) ||
      key.includes(normalizePersonKey(f.name))
  );
  return hit?.id;
}
