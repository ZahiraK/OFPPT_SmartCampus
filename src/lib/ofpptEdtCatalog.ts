import type { Groupe } from '@/types';
import { edtGroupesExtraStorageKey } from './edtEstablishment';
import { loadJson, saveJson } from './demoStorage';

export type OfpptFiliereCode = 'DEV' | 'GES' | 'COM';

export const OFPPT_POLE_ID = 'pole-ofppt';
export const OFPPT_POLE_LABEL = 'Centre OFPPT — 3 filières';

export interface OfpptFiliereDef {
  code: OfpptFiliereCode;
  label: string;
  filiereId: string;
}

export interface OfpptGroupeDef {
  code: string;
  name: string;
  filiereCode: OfpptFiliereCode;
  groupeId: string;
  annee?: '1' | '2';
}

export const OFPPT_FILIERES: OfpptFiliereDef[] = [
  { code: 'DEV', label: 'Développement Digital', filiereId: 'fil-ofppt-dev' },
  { code: 'GES', label: 'Gestion des entreprises', filiereId: 'fil-ofppt-ges' },
  { code: 'COM', label: 'Commerce et marketing', filiereId: 'fil-ofppt-com' },
];

export const OFPPT_GROUPES_SEED: OfpptGroupeDef[] = [
  { code: 'DEVWFS201', name: 'DEV WFS 201', filiereCode: 'DEV', groupeId: 'grp-ofppt-dev-1', annee: '2' },
  { code: 'GESWFS101', name: 'GES WFS 101', filiereCode: 'GES', groupeId: 'grp-ofppt-ges-1', annee: '1' },
  { code: 'COMWFS201', name: 'COM WFS 201', filiereCode: 'COM', groupeId: 'grp-ofppt-com-1', annee: '2' },
];

export const OFPPT_DEMO_FORMATEURS = [
  { id: 'form-ofppt-001', name: 'Ahmed Tazi', email: 'ahmed.tazi@ofppt.ma' },
  { id: 'form-ofppt-002', name: 'Sara Idrissi', email: 'sara.idrissi@ofppt.ma' },
  { id: 'form-ofppt-003', name: 'Youssef Alaoui', email: 'youssef.alaoui@ofppt.ma' },
] as const;

function extraKey() {
  return edtGroupesExtraStorageKey('ofppt');
}

export function loadExtraOfpptGroupes(): OfpptGroupeDef[] {
  return loadJson<OfpptGroupeDef>(extraKey());
}

export function saveExtraOfpptGroupes(items: OfpptGroupeDef[]): void {
  saveJson(extraKey(), items);
  window.dispatchEvent(new Event('cmc-pole-groupes-updated'));
}

export function listOfpptGroupes(): OfpptGroupeDef[] {
  const extra = loadExtraOfpptGroupes();
  const seen = new Set(OFPPT_GROUPES_SEED.map((g) => g.code.toUpperCase()));
  const merged = [...OFPPT_GROUPES_SEED];
  for (const g of extra) {
    const key = g.code.toUpperCase();
    if (!seen.has(key)) {
      merged.push(g);
      seen.add(key);
    }
  }
  return merged;
}

export function filieresWithOfpptGroupes() {
  return OFPPT_FILIERES.map((filiere) => ({
    filiere,
    groupes: groupesForOfpptFiliere(filiere.code),
  }));
}

export function isCustomOfpptGroupe(g: OfpptGroupeDef): boolean {
  return !OFPPT_GROUPES_SEED.some((s) => s.groupeId === g.groupeId);
}

export function ofpptGroupeToGroupe(def: OfpptGroupeDef): Groupe {
  const filiere = OFPPT_FILIERES.find((f) => f.code === def.filiereCode)!;
  return {
    id: def.groupeId,
    name: def.name,
    filiereId: filiere.filiereId,
    poleId: OFPPT_POLE_ID,
  };
}

export function getOfpptFiliereByCode(code: string): OfpptFiliereDef | undefined {
  const c = code.trim().toUpperCase() as OfpptFiliereCode;
  return OFPPT_FILIERES.find((f) => f.code === c);
}

export function getOfpptGroupeByCode(code: string): OfpptGroupeDef | undefined {
  const key = code.trim().toUpperCase();
  return listOfpptGroupes().find((g) => g.code.toUpperCase() === key);
}

export function getOfpptGroupeById(groupeId: string): OfpptGroupeDef | undefined {
  return listOfpptGroupes().find((g) => g.groupeId === groupeId);
}

export function groupesForOfpptFiliere(code: OfpptFiliereCode): OfpptGroupeDef[] {
  return listOfpptGroupes().filter((g) => g.filiereCode === code);
}

export function generateNextOfpptGroupeCode(filiereCode: OfpptFiliereCode): string {
  const prefix =
    filiereCode === 'DEV' ? 'DEVWFS' : filiereCode === 'GES' ? 'GESWFS' : 'COMWFS';
  let max = 0;
  for (const g of listOfpptGroupes()) {
    if (g.filiereCode !== filiereCode) continue;
    const upper = g.code.toUpperCase();
    if (!upper.startsWith(prefix)) continue;
    const tail = upper.slice(prefix.length).replace(/\D/g, '');
    const n = parseInt(tail, 10);
    if (!Number.isNaN(n)) max = Math.max(max, n);
  }
  return `${prefix}${max + 1}`;
}

export interface AddOfpptGroupeInput {
  code?: string;
  name: string;
  filiereCode: OfpptFiliereCode;
  annee?: '1' | '2';
}

export function addOfpptGroupe(
  input: AddOfpptGroupeInput
): { ok: true; groupe: OfpptGroupeDef } | { ok: false; error: string } {
  const name = input.name.trim();
  if (!name) return { ok: false, error: 'Indiquez le nom de la classe.' };
  const code = (input.code?.trim() || generateNextOfpptGroupeCode(input.filiereCode)).toUpperCase();
  if (!getOfpptFiliereByCode(input.filiereCode)) {
    return { ok: false, error: 'Filière invalide.' };
  }
  if (listOfpptGroupes().some((g) => g.code.toUpperCase() === code)) {
    return { ok: false, error: `Le code « ${code} » existe déjà.` };
  }
  const groupe: OfpptGroupeDef = {
    code,
    name,
    filiereCode: input.filiereCode,
    groupeId: `grp-ofppt-${input.filiereCode.toLowerCase()}-${code.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    annee: input.annee ?? '1',
  };
  const extra = loadExtraOfpptGroupes();
  extra.push(groupe);
  saveExtraOfpptGroupes(extra);
  return { ok: true, groupe };
}

export interface UpdateOfpptGroupeInput {
  groupeId: string;
  name: string;
  filiereCode: OfpptFiliereCode;
  annee?: '1' | '2';
}

export function updateCustomOfpptGroupe(
  input: UpdateOfpptGroupeInput
): { ok: true; groupe: OfpptGroupeDef } | { ok: false; error: string } {
  const g = getOfpptGroupeById(input.groupeId);
  if (!g || !isCustomOfpptGroupe(g)) {
    return { ok: false, error: 'Seules les classes ajoutées manuellement peuvent être modifiées.' };
  }
  const name = input.name.trim();
  if (!name) return { ok: false, error: 'Indiquez le nom de la classe.' };
  if (!getOfpptFiliereByCode(input.filiereCode)) {
    return { ok: false, error: 'Filière invalide.' };
  }
  const updated: OfpptGroupeDef = {
    ...g,
    name,
    filiereCode: input.filiereCode,
    annee: input.annee ?? g.annee ?? '1',
  };
  const extra = loadExtraOfpptGroupes();
  const idx = extra.findIndex((x) => x.groupeId === input.groupeId);
  if (idx < 0) return { ok: false, error: 'Classe introuvable.' };
  extra[idx] = updated;
  saveExtraOfpptGroupes(extra);
  return { ok: true, groupe: updated };
}

export function removeCustomOfpptGroupe(groupeId: string): boolean {
  const g = getOfpptGroupeById(groupeId);
  if (!g || !isCustomOfpptGroupe(g)) return false;
  const extra = loadExtraOfpptGroupes();
  const next = extra.filter((x) => x.groupeId !== groupeId);
  if (next.length === extra.length) return false;
  saveExtraOfpptGroupes(next);
  return true;
}
