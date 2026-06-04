import type { AnneeFormation, EstablishmentId, Role } from '@/types';

export const APP_VERSION = '1.0.0';

export const ROLE_ROUTES: Record<Role, string> = {
  stagiaire: '/stagiaire/dashboard',
  formateur: '/formateur/dashboard',
  admin: '/admin/dashboard',
  chefpole: '/chefpole/dashboard',
  gestionnaire: '/gestionnaire/dashboard',
};

export const DEMO_CREDENTIALS_CMC: Record<
  Role,
  { email: string; password: string; name: string }
> = {
  stagiaire: {
    email: 'youssef.elamrani@cmc.ma',
    password: 'demo123',
    name: 'Youssef El Amrani (Groupe Digital 1)',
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

export const DEMO_CREDENTIALS_OFPPT: Record<
  Exclude<Role, 'chefpole'>,
  { email: string; password: string; name: string }
> = {
  stagiaire: {
    email: 'sara.idrissi@ofppt.ma',
    password: 'demo123',
    name: 'Sara Idrissi',
  },
  formateur: {
    email: 'ahmed.tazi@ofppt.ma',
    password: 'demo123',
    name: 'Ahmed Tazi',
  },
  admin: {
    email: 'admin@ofppt.ma',
    password: 'demo123',
    name: 'Admin OFPPT',
  },
  gestionnaire: {
    email: 'gestionnaire@ofppt.ma',
    password: 'demo123',
    name: 'Gestionnaire OFPPT',
  },
};

/** @deprecated Utiliser getDemoCredentials(establishmentId) */
export const DEMO_CREDENTIALS = DEMO_CREDENTIALS_CMC;

export function getDemoCredentials(establishmentId: EstablishmentId) {
  return establishmentId === 'ofppt' ? DEMO_CREDENTIALS_OFPPT : DEMO_CREDENTIALS_CMC;
}

export const TIME_SLOTS = Array.from({ length: 11 }, (_, i) => 8 + i);

export const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'] as const;

/** Groupe démo stagiaire CMC (DEVWFS202) */
export const DEMO_GROUPE_ID_CMC = 'grp-digital-1';
/** Groupe démo stagiaire OFPPT */
export const DEMO_GROUPE_ID_OFPPT = 'grp-ofppt-dev-1';
/** @deprecated Préférer getDemoGroupeId(establishmentId) */
export const DEMO_GROUPE_ID = DEMO_GROUPE_ID_CMC;

export function getDemoGroupeId(establishmentId: EstablishmentId = 'cmc'): string {
  return establishmentId === 'ofppt' ? DEMO_GROUPE_ID_OFPPT : DEMO_GROUPE_ID_CMC;
}

export const ACADEMIC_YEAR = '2025-2026';

/** Catalogue modules pour saisie formateur (notes OFPPT) */
export interface ModuleCatalogItem {
  id: string;
  code: string;
  name: string;
  poleId?: string;
  /** Si le code ne suit pas M1xx/M2xx (ex. EGTSA206) */
  anneeFormation?: AnneeFormation;
}

const POLE_DIGITAL = 'pole-digital';

function catalogModule(
  code: string,
  name: string,
  extra?: Pick<ModuleCatalogItem, 'anneeFormation'>
): ModuleCatalogItem {
  return {
    id: `mod-${code.toLowerCase()}`,
    code,
    name,
    poleId: POLE_DIGITAL,
    ...extra,
  };
}

/** Codes M1xx = 1ère année, M2xx = 2ème année (voir moduleYear.ts) */
export const MODULE_CATALOG: ModuleCatalogItem[] = [
  catalogModule('M101', 'Se situer au regard du métier et de la démarche de formation'),
  catalogModule('M102', 'Acquérir les bases de l’algorithmique'),
  catalogModule('M103', 'Programmer en Orienté Objet'),
  catalogModule('M104', 'Développer des sites web statiques'),
  catalogModule('M105', 'Programmer en JavaScript'),
  catalogModule('M106', 'Manipuler des bases de données'),
  catalogModule('M107', 'Développer des sites web dynamiques'),
  catalogModule('M108', 'S’initier à la sécurité des systèmes d’information'),
  catalogModule('EGTSA206', 'Culture et techniques avancées du numérique', {
    anneeFormation: 1,
  }),
  catalogModule('M201', 'Préparation d’un projet web'),
  catalogModule('M202', 'Approche agile'),
  catalogModule('M203', 'Gestion des données'),
  catalogModule('M204', 'Développement front-end'),
  catalogModule('M205', 'Développement back-end'),
  catalogModule('M206', 'Création d’une application Cloud native'),
  catalogModule('M207', 'Projet de synthèse'),
  catalogModule('M208', 'Intégration du milieu professionnel'),
];

export function getModuleCatalogItem(code: string): ModuleCatalogItem | undefined {
  return MODULE_CATALOG.find((m) => m.code === code);
}

/** Module démo par défaut (saisie notes / cours) */
export const DEMO_MODULE = getModuleCatalogItem('M205')!;

export const FILIERE_LABELS: Record<string, string> = {
  'fil-digital-dev': 'Développement Digital',
};

export const COLLECTIONS = {
  users: 'users',
  poles: 'poles',
  filieres: 'filieres',
  groupes: 'groupes',
  modules: 'modules',
  sessions: 'sessions',
  presences: 'presences',
  notes: 'notes',
  moduleGrades: 'moduleGrades',
  demandes: 'demandes',
  lostItems: 'lostItems',
  terrains: 'terrains',
  reservations: 'reservations',
  cours: 'cours',
  evenements: 'evenements',
  activity: 'activity',
  notifications: 'notifications',
  justifications: 'justifications',
} as const;

/** Classe / groupe par défaut (import Excel) */
export const DEFAULT_CLASSE_GROUPE = 'Digital-groupe1';
