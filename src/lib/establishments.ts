import type { EstablishmentId, Role } from '@/types';
import logoCmc from '@/assets/logo-icon.png';
import { applyPrimaryPalette } from '@/lib/themeColors';

export interface EstablishmentFeatures {
  terrains: boolean;
  fablab: boolean;
  lostFound: boolean;
  evenements: boolean;
}

export interface EstablishmentConfig {
  id: EstablishmentId;
  appName: string;
  appSubtitle: string;
  logo: string;
  logoAlt: string;
  themeId: EstablishmentId;
  roles: Role[];
  features: EstablishmentFeatures;
  poleCountLabel: string;
  filiereCountLabel: string;
}

export const ESTABLISHMENTS: Record<EstablishmentId, EstablishmentConfig> = {
  cmc: {
    id: 'cmc',
    appName: 'CMC SmartCampus',
    appSubtitle: 'Cité des Métiers et des Compétences',
    logo: logoCmc,
    logoAlt: 'CMC — Cité des Métiers et des Compétences',
    themeId: 'cmc',
    roles: ['stagiaire', 'formateur', 'admin', 'chefpole', 'gestionnaire'],
    features: {
      terrains: true,
      fablab: true,
      lostFound: true,
      evenements: true,
    },
    poleCountLabel: '6+ pôles · 30+ filières',
    filiereCountLabel: 'Digital, Santé, Gestion, Tourisme, Électricité…',
  },
  ofppt: {
    id: 'ofppt',
    appName: 'OFPPT SmartCampus',
    appSubtitle: 'Office de la Formation Professionnelle et de la Promotion du Travail',
    logo: '/ofppt-logo.png',
    logoAlt: 'OFPPT — Office de la Formation Professionnelle et de la Promotion du Travail',
    themeId: 'ofppt',
    roles: ['stagiaire', 'formateur', 'admin', 'gestionnaire'],
    features: {
      terrains: false,
      fablab: false,
      lostFound: false,
      evenements: true,
    },
    poleCountLabel: '3 filières',
    filiereCountLabel: 'Centre de formation compact',
  },
};

export function getEstablishment(id: EstablishmentId): EstablishmentConfig {
  return ESTABLISHMENTS[id];
}

export function getRolesForEstablishment(id: EstablishmentId): Role[] {
  return ESTABLISHMENTS[id].roles;
}

export function isRoleAllowedInEstablishment(role: Role, id: EstablishmentId): boolean {
  return ESTABLISHMENTS[id].roles.includes(role);
}

export function applyEstablishmentTheme(id: EstablishmentId) {
  applyPrimaryPalette(id);
}
