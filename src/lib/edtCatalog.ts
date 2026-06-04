import type { DigitalFiliereCode, Groupe } from '@/types';
import {
  loadExtraDigitalGroupes,
  saveExtraDigitalGroupes,
} from './edtGroupesStorage';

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
export const DIGITAL_POLE_LABEL = 'Pôle Digital / AI';

/** Filières du pôle, chacune avec ses propres classes (groupes OFPPT). */
export function filieresWithGroupes(): { filiere: DigitalFiliereDef; groupes: DigitalGroupeDef[] }[] {
  return DIGITAL_FILIERES.map((filiere) => ({
    filiere,
    groupes: groupesForFiliere(filiere.code),
  }));
}

export const DIGITAL_FILIERES: DigitalFiliereDef[] = [
  { code: 'ID', label: 'Infographie Digital', filiereId: 'fil-digital-id' },
  { code: 'DEV', label: 'Développement Digital', filiereId: 'fil-digital-dev' },
  { code: 'DD', label: 'Digital Design', filiereId: 'fil-digital-dd' },
];

/** Classes livrées en démo (le chef de pôle peut en ajouter d’autres) */
export const DIGITAL_GROUPES_SEED: DigitalGroupeDef[] = [
  { code: 'DEVWFS201', name: 'DEV WFS 201', filiereCode: 'DEV', groupeId: 'grp-dev-201', annee: '1' },
  { code: 'DEVWFS202', name: 'DEV WFS 202', filiereCode: 'DEV', groupeId: 'grp-fil-digital-dev-1', annee: '2' },
  { code: 'DEVWFS203', name: 'DEV WFS 203', filiereCode: 'DEV', groupeId: 'grp-dev-203', annee: '2' },
  { code: 'IDG101', name: 'ID Groupe 101', filiereCode: 'ID', groupeId: 'grp-id-101', annee: '1' },
  { code: 'IDG102', name: 'ID Groupe 102', filiereCode: 'ID', groupeId: 'grp-id-102', annee: '2' },
  { code: 'DDG201', name: 'DD Groupe 201', filiereCode: 'DD', groupeId: 'grp-dd-201', annee: '1' },
  { code: 'DDG202', name: 'DD Groupe 202', filiereCode: 'DD', groupeId: 'grp-dd-202', annee: '2' },
];

/** @deprecated Préférer listDigitalGroupes() */
export const DIGITAL_GROUPES = DIGITAL_GROUPES_SEED;

/** Toutes les classes du pôle (démo + ajouts chef de pôle) */
export function listDigitalGroupes(): DigitalGroupeDef[] {
  const extra = loadExtraDigitalGroupes();
  const seen = new Set(DIGITAL_GROUPES_SEED.map((g) => g.code.toUpperCase()));
  const merged = [...DIGITAL_GROUPES_SEED];
  for (const g of extra) {
    const key = g.code.toUpperCase();
    if (!seen.has(key)) {
      merged.push(g);
      seen.add(key);
    }
  }
  return merged;
}

export function isCustomDigitalGroupe(g: DigitalGroupeDef): boolean {
  return !DIGITAL_GROUPES_SEED.some((s) => s.groupeId === g.groupeId);
}

export function digitalGroupeToGroupe(def: DigitalGroupeDef): Groupe {
  const filiere = DIGITAL_FILIERES.find((f) => f.code === def.filiereCode)!;
  return {
    id: def.groupeId,
    name: def.name,
    filiereId: filiere.filiereId,
    poleId: DIGITAL_POLE_ID,
  };
}

export interface AddDigitalGroupeInput {
  /** Optionnel — généré automatiquement si absent */
  code?: string;
  name: string;
  filiereCode: DigitalFiliereCode;
  annee?: '1' | '2';
}

/** Prochain code OFPPT libre pour une filière (ex. DEVWFS204) */
export function generateNextGroupeCode(filiereCode: DigitalFiliereCode): string {
  const prefix =
    filiereCode === 'DEV' ? 'DEVWFS' : filiereCode === 'ID' ? 'IDG' : 'DDG';
  let max = 0;
  for (const g of listDigitalGroupes()) {
    if (g.filiereCode !== filiereCode) continue;
    const upper = g.code.toUpperCase();
    if (!upper.startsWith(prefix)) continue;
    const tail = upper.slice(prefix.length).replace(/\D/g, '');
    const n = parseInt(tail, 10);
    if (!Number.isNaN(n)) max = Math.max(max, n);
  }
  return `${prefix}${max + 1}`;
}

export function addDigitalGroupe(
  input: AddDigitalGroupeInput
): { ok: true; groupe: DigitalGroupeDef } | { ok: false; error: string } {
  const name = input.name.trim();
  if (!name) return { ok: false, error: 'Indiquez le nom de la classe.' };
  const code = (input.code?.trim() || generateNextGroupeCode(input.filiereCode)).toUpperCase();
  if (!getFiliereByCode(input.filiereCode)) {
    return { ok: false, error: 'Filière invalide.' };
  }
  if (listDigitalGroupes().some((g) => g.code.toUpperCase() === code)) {
    return { ok: false, error: `Le code « ${code} » existe déjà.` };
  }

  const groupe: DigitalGroupeDef = {
    code,
    name,
    filiereCode: input.filiereCode,
    groupeId: `grp-${input.filiereCode.toLowerCase()}-${code.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    annee: input.annee ?? '1',
  };

  const extra = loadExtraDigitalGroupes();
  extra.push(groupe);
  saveExtraDigitalGroupes(extra);
  return { ok: true, groupe };
}

export interface UpdateDigitalGroupeInput {
  groupeId: string;
  name: string;
  filiereCode: DigitalFiliereCode;
  annee?: '1' | '2';
}

export function updateCustomDigitalGroupe(
  input: UpdateDigitalGroupeInput
): { ok: true; groupe: DigitalGroupeDef } | { ok: false; error: string } {
  const g = getGroupeById(input.groupeId);
  if (!g || !isCustomDigitalGroupe(g)) {
    return { ok: false, error: 'Seules les classes ajoutées manuellement peuvent être modifiées.' };
  }
  const name = input.name.trim();
  if (!name) return { ok: false, error: 'Indiquez le nom de la classe.' };
  if (!getFiliereByCode(input.filiereCode)) {
    return { ok: false, error: 'Filière invalide.' };
  }

  const updated: DigitalGroupeDef = {
    ...g,
    name,
    filiereCode: input.filiereCode,
    annee: input.annee ?? g.annee ?? '1',
  };

  const extra = loadExtraDigitalGroupes();
  const idx = extra.findIndex((x) => x.groupeId === input.groupeId);
  if (idx < 0) return { ok: false, error: 'Classe introuvable.' };
  extra[idx] = updated;
  saveExtraDigitalGroupes(extra);
  return { ok: true, groupe: updated };
}

export function removeCustomDigitalGroupe(groupeId: string): boolean {
  const g = getGroupeById(groupeId);
  if (!g || !isCustomDigitalGroupe(g)) return false;
  const extra = loadExtraDigitalGroupes();
  const next = extra.filter((x) => x.groupeId !== groupeId);
  if (next.length === extra.length) return false;
  saveExtraDigitalGroupes(next);
  return true;
}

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
  return listDigitalGroupes().find((g) => g.code.toUpperCase() === key);
}

export function getGroupeById(groupeId: string): DigitalGroupeDef | undefined {
  return listDigitalGroupes().find((g) => g.groupeId === groupeId);
}

export function groupesForFiliere(code: DigitalFiliereCode): DigitalGroupeDef[] {
  return listDigitalGroupes().filter((g) => g.filiereCode === code);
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
