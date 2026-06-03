import type { Role } from '@/types';

export const APP_VERSION = '1.0.0';

export const ROLE_ROUTES: Record<Role, string> = {
  stagiaire: '/stagiaire/dashboard',
  formateur: '/formateur/dashboard',
  admin: '/admin/dashboard',
  chefpole: '/chefpole/dashboard',
  gestionnaire: '/gestionnaire/dashboard',
};

export const DEMO_CREDENTIALS: Record<
  Role,
  { email: string; password: string; name: string }
> = {
  stagiaire: {
    email: 'youssef.elamrani@cmc.ma',
    password: 'demo123',
    name: 'Youssef El Amrani',
  },
  formateur: {
    email: 'karim.bennani@cmc.ma',
    password: 'demo123',
    name: 'Karim Bennani',
  },
  admin: {
    email: 'admin@cmc.ma',
    password: 'demo123',
    name: 'Admin CMC',
  },
  chefpole: {
    email: 'chef.digital@cmc.ma',
    password: 'demo123',
    name: 'Chef Pôle Digital',
  },
  gestionnaire: {
    email: 'gestionnaire@cmc.ma',
    password: 'demo123',
    name: 'Gestionnaire CMC',
  },
};

export const TIME_SLOTS = Array.from({ length: 11 }, (_, i) => 8 + i);

export const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'] as const;

export const COLLECTIONS = {
  users: 'users',
  poles: 'poles',
  filieres: 'filieres',
  groupes: 'groupes',
  modules: 'modules',
  sessions: 'sessions',
  presences: 'presences',
  notes: 'notes',
  demandes: 'demandes',
  lostItems: 'lostItems',
  terrains: 'terrains',
  reservations: 'reservations',
  cours: 'cours',
  paiements: 'paiements',
  evenements: 'evenements',
  activity: 'activity',
  notifications: 'notifications',
  justifications: 'justifications',
} as const;

/** Classe / groupe par défaut (import Excel) */
export const DEFAULT_CLASSE_GROUPE = 'Digital-groupe1';
