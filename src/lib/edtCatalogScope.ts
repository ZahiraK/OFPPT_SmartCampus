import type { EstablishmentId } from '@/types';
import type { DigitalFiliereCode } from '@/types';
import {
  addDigitalGroupe,
  DIGITAL_FILIERES,
  DIGITAL_POLE_ID,
  DIGITAL_POLE_LABEL,
  filieresWithGroupes as digitalFilieresWithGroupes,
  generateNextGroupeCode,
  getFiliereByCode as getDigitalFiliereByCode,
  getGroupeByCode as getDigitalGroupeByCode,
  getGroupeById as getDigitalGroupeById,
  groupesForFiliere as digitalGroupesForFiliere,
  isCustomDigitalGroupe,
  listDigitalGroupes,
  removeCustomDigitalGroupe,
  updateCustomDigitalGroupe,
  DEMO_FORMATEURS as CMC_DEMO_FORMATEURS,
  type DigitalGroupeDef,
  type DigitalFiliereDef,
  normalizePersonKey,
  resolveFormateurId as resolveCmcFormateurId,
} from './edtCatalog';
import {
  addOfpptGroupe,
  getOfpptFiliereByCode,
  getOfpptGroupeByCode,
  getOfpptGroupeById,
  groupesForOfpptFiliere,
  isCustomOfpptGroupe,
  listOfpptGroupes,
  OFPPT_DEMO_FORMATEURS,
  OFPPT_FILIERES,
  OFPPT_POLE_ID,
  OFPPT_POLE_LABEL,
  generateNextOfpptGroupeCode,
  removeCustomOfpptGroupe,
  updateCustomOfpptGroupe,
  type OfpptFiliereCode,
  type OfpptGroupeDef,
  type OfpptFiliereDef,
} from './ofpptEdtCatalog';
import { resolveEdtEstablishmentId } from './edtEstablishment';

export type EdtGroupeDef = DigitalGroupeDef | OfpptGroupeDef;
export type EdtFiliereDef = DigitalFiliereDef | OfpptFiliereDef;
export type EdtFiliereCode = DigitalFiliereCode | OfpptFiliereCode;

export function getEdtPoleId(establishmentId?: EstablishmentId): string {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt' ? OFPPT_POLE_ID : DIGITAL_POLE_ID;
}

export function getEdtPoleLabel(establishmentId?: EstablishmentId): string {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt' ? OFPPT_POLE_LABEL : DIGITAL_POLE_LABEL;
}

export function listEdtFilieres(establishmentId?: EstablishmentId): EdtFiliereDef[] {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt' ? OFPPT_FILIERES : DIGITAL_FILIERES;
}

export function listEdtGroupes(establishmentId?: EstablishmentId): EdtGroupeDef[] {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt'
    ? listOfpptGroupes()
    : listDigitalGroupes();
}

export function filieresWithEdtGroupes(establishmentId?: EstablishmentId) {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt'
    ? OFPPT_FILIERES.map((filiere) => ({
        filiere,
        groupes: groupesForOfpptFiliere(filiere.code),
      }))
    : digitalFilieresWithGroupes();
}

export function getEdtFiliereByCode(code: string, establishmentId?: EstablishmentId) {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt'
    ? getOfpptFiliereByCode(code)
    : getDigitalFiliereByCode(code);
}

export function getEdtGroupeByCode(code: string, establishmentId?: EstablishmentId) {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt'
    ? getOfpptGroupeByCode(code)
    : getDigitalGroupeByCode(code);
}

export function getEdtGroupeById(groupeId: string, establishmentId?: EstablishmentId) {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt'
    ? getOfpptGroupeById(groupeId)
    : getDigitalGroupeById(groupeId);
}

export function groupesForEdtFiliere(
  code: EdtFiliereCode,
  establishmentId?: EstablishmentId
): EdtGroupeDef[] {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt'
    ? groupesForOfpptFiliere(code as OfpptFiliereCode)
    : digitalGroupesForFiliere(code as DigitalFiliereCode);
}

export function isCustomEdtGroupe(g: EdtGroupeDef, establishmentId?: EstablishmentId): boolean {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt'
    ? isCustomOfpptGroupe(g as OfpptGroupeDef)
    : isCustomDigitalGroupe(g as DigitalGroupeDef);
}

export interface AddEdtGroupeInput {
  code?: string;
  name: string;
  filiereCode: EdtFiliereCode;
  annee?: '1' | '2';
}

export interface UpdateEdtGroupeInput {
  groupeId: string;
  name: string;
  filiereCode: EdtFiliereCode;
  annee?: '1' | '2';
}

export function addEdtGroupe(input: AddEdtGroupeInput, establishmentId?: EstablishmentId) {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt'
    ? addOfpptGroupe(input as Parameters<typeof addOfpptGroupe>[0])
    : addDigitalGroupe(input as Parameters<typeof addDigitalGroupe>[0]);
}

export function updateCustomEdtGroupe(
  input: UpdateEdtGroupeInput,
  establishmentId?: EstablishmentId
) {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt'
    ? updateCustomOfpptGroupe(input as Parameters<typeof updateCustomOfpptGroupe>[0])
    : updateCustomDigitalGroupe(input as Parameters<typeof updateCustomDigitalGroupe>[0]);
}

export function removeCustomEdtGroupe(groupeId: string, establishmentId?: EstablishmentId): boolean {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt'
    ? removeCustomOfpptGroupe(groupeId)
    : removeCustomDigitalGroupe(groupeId);
}

export function generateNextEdtGroupeCode(
  filiereCode: EdtFiliereCode,
  establishmentId?: EstablishmentId
): string {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt'
    ? generateNextOfpptGroupeCode(filiereCode as OfpptFiliereCode)
    : generateNextGroupeCode(filiereCode as DigitalFiliereCode);
}

export { normalizePersonKey };

export function resolveEdtFormateurId(nameOrEmail: string, establishmentId?: EstablishmentId): string | undefined {
  const key = normalizePersonKey(nameOrEmail);
  const list =
    resolveEdtEstablishmentId(establishmentId) === 'ofppt'
      ? OFPPT_DEMO_FORMATEURS
      : CMC_DEMO_FORMATEURS;
  const hit = list.find(
    (f) =>
      normalizePersonKey(f.name) === key ||
      normalizePersonKey(f.email) === key ||
      normalizePersonKey(f.name).includes(key) ||
      key.includes(normalizePersonKey(f.name))
  );
  return hit?.id ?? resolveCmcFormateurId(nameOrEmail);
}
