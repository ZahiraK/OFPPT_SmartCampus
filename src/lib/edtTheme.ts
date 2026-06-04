import type { EstablishmentId } from '@/types';
import { CMC_PALETTE, OFPPT_LOGO, OFPPT_PALETTE } from './themeColors';
import { resolveEdtEstablishmentId } from './edtEstablishment';

/** Couleurs grille EDT — CMC (inchangé) */
export const CMC_EDT_COLORS = {
  primary: '2BAABC',
  primary50: 'F0FBFC',
  primary100: 'D0F2F5',
  primary200: 'A6E6EC',
  primary500: '1E8FA0',
  neutral50: 'F8F9F9',
  neutral100: 'F0F2F2',
  neutral200: 'E4E8E8',
  neutral500: '6B7878',
  neutral800: '2C2C2C',
  white: 'FFFFFF',
} as const;

/** Couleurs grille EDT — alignées sur le logo OFPPT (bleu + vert losange) */
export const OFPPT_EDT_COLORS = {
  primary: OFPPT_LOGO.blue.replace('#', '').toUpperCase(),
  primary50: 'EEF5FB',
  primary100: 'D4E6F4',
  primary200: 'A3C8E6',
  primary500: '003D74',
  neutral50: 'F5F7FA',
  neutral100: 'E8ECF0',
  neutral200: 'D4DCE4',
  neutral500: '6B7878',
  neutral800: '2C2C2C',
  white: 'FFFFFF',
} as const;

export type EdtColorPalette = {
  primary: string;
  primary50: string;
  primary100: string;
  primary200: string;
  primary500: string;
  neutral50: string;
  neutral100: string;
  neutral200: string;
  neutral500: string;
  neutral800: string;
  white: string;
};

export function getEdtColors(establishmentId?: EstablishmentId): EdtColorPalette {
  return resolveEdtEstablishmentId(establishmentId) === 'ofppt'
    ? OFPPT_EDT_COLORS
    : CMC_EDT_COLORS;
}

/** Classe Tailwind surlignage séance (primary-* suit déjà le thème établissement) */
export const edtHighlightClass = 'bg-primary-100';

export function getEdtChartPrimaryHex(establishmentId?: EstablishmentId): string {
  const p = resolveEdtEstablishmentId(establishmentId) === 'ofppt' ? OFPPT_PALETTE : CMC_PALETTE;
  return p[400];
}
