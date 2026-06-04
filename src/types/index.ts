export type Role = 'stagiaire' | 'formateur' | 'admin' | 'chefpole' | 'gestionnaire';

export type EstablishmentId = 'cmc' | 'ofppt';

/** 1 = 1ère année de formation, 2 = 2ème année */
export type AnneeFormation = 1 | 2;

export interface User {
  uid: string;
  role: Role;
  displayName: string;
  email: string;
  establishmentId: EstablishmentId;
  /** Id document students/stag-XXX (présences & notifications) */
  stagiaireId?: string;
  photoURL?: string;
  poleId?: string;
  groupeId?: string;
  filiereId?: string;
  /** Identifiant OFPPT (CEF) — utilisé pour import/export notes */
  cef?: string;
  /** Année de formation en cours (1ère ou 2ème année) */
  anneeFormation?: AnneeFormation;
  /** Libellé filière affiché sur le relevé */
  filiereLabel?: string;
}

export interface Pole {
  id: string;
  name: string;
  color: string;
  chefId: string;
}

export interface Filiere {
  id: string;
  name: string;
  poleId: string;
}

export interface Groupe {
  id: string;
  name: string;
  filiereId: string;
  poleId: string;
}

export interface Module {
  id: string;
  name: string;
  poleId?: string;
}

export type SessionType = 'présentiel' | 'online' | 'langues';

export interface Session {
  id: string;
  moduleId: string;
  moduleName?: string;
  formateurId: string;
  formateurName?: string;
  groupeId: string;
  groupeName?: string;
  salle: string;
  dateTime: Date;
  duration: number;
  type: SessionType;
  code4digit?: string;
  poleId: string;
}

export interface Presence {
  id?: string;
  stagiaireId: string;
  sessionId: string;
  moduleName?: string;
  status: 'présent' | 'absent';
  method: 'facial' | 'code' | 'manual';
  timestamp: Date;
}

/** Élément de note contesté dans une réclamation */
export type ReclamationTarget =
  | 'cc1'
  | 'cc2'
  | 'cc3'
  | 'efm'
  | 'moyenne_controles'
  | 'moyenne_module'
  | 'autre';

export interface GradeReclamationSnapshot {
  cc1: string;
  cc2: string;
  cc3: string;
  efm: string;
  moyenneControles: string;
  moyenneModule: string;
}

export interface GradeReclamationMeta {
  gradeId: string;
  moduleCode: string;
  moduleName: string;
  academicYear: string;
  anneeFormation: AnneeFormation;
  target: ReclamationTarget;
  snapshot: GradeReclamationSnapshot;
}

export interface Demande {
  id: string;
  stagiaireId: string;
  stagiaireName?: string;
  type: string;
  message: string;
  status: 'pending' | 'processing' | 'closed' | 'rejected';
  adminReply?: string;
  formateurReply?: string;
  /** Réponse du gestionnaire (attestations, scolarité) */
  gestionnaireReply?: string;
  createdAt: Date;
  /** Formateur ayant publié la note contestée */
  formateurId?: string;
  groupeId?: string;
  poleId?: string;
  /** Rempli lorsque type = Réclamation liée à une note publiée */
  gradeReclamation?: GradeReclamationMeta;
}

export interface LostItem {
  id: string;
  stagiaireId: string;
  photoURL: string;
  description: string;
  tags: string[];
  status: 'perdu' | 'trouvé' | 'réclamé';
  createdAt?: Date;
}

/** @deprecated Utiliser ModuleGrade — conservé pour compatibilité seed */
export interface Note {
  id?: string;
  stagiaireId: string;
  moduleId: string;
  moduleName?: string;
  type: string;
  value: number;
  formateurId: string;
  date: Date;
  appreciation?: string;
}

export type CcAbsentSlot = 'cc2' | 'cc3';

export interface StagiaireRef {
  id: string;
  cef: string;
  nom: string;
  prenom: string;
  name: string;
  groupeId: string;
  poleId: string;
  anneeFormation: AnneeFormation;
  cin?: string;
  absences?: number;
  justified?: number;
}

export interface ModuleGrade {
  id?: string;
  cef: string;
  stagiaireId: string;
  moduleId: string;
  moduleCode: string;
  moduleName: string;
  /** 1ère ou 2ème année de formation */
  anneeFormation: AnneeFormation;
  /** Année scolaire ex. 2025-2026 */
  academicYear: string;
  groupeId: string;
  poleId: string;
  cc1: number | null;
  cc2: number | null;
  cc3: number | null;
  efm: number | null;
  /** Absent sans justificatif → 0 dans la moyenne */
  cc1Absent?: boolean;
  cc2Absent?: boolean;
  cc3Absent?: boolean;
  efmAbsent?: boolean;
  moyenneControles: number | null;
  moyenneModule: number | null;
  published: boolean;
  formateurId: string;
  updatedAt: Date;
}

export interface Reservation {
  id?: string;
  stagiaireId: string;
  terrainId: string;
  date: Date;
  slot: string;
  status: 'confirmed' | 'cancelled';
}

export interface Terrain {
  id: string;
  name: string;
  capacity: number;
  available: boolean;
  imageUrl: string;
  sport: 'football' | 'basketball' | 'volleyball';
}

export type CoursResourceType = 'cours' | 'tp' | 'announcement';

export interface CoursFile {
  id: string;
  classId: string;
  groupeCode: string;
  moduleId?: string;
  moduleName?: string;
  name: string;
  type: CoursResourceType;
  /** Texte pour annonces (ex. séance annulée) */
  content?: string;
  uploadDate: Date;
  formateurName: string;
  url?: string;
}

export interface Evenement {
  id: string;
  title: string;
  date: Date;
  poleId?: string;
  /** Affiche poster vertical (campus) */
  posterUrl?: string;
  description: string;
  /** Lieu ou salle (optionnel) */
  location?: string;
}

/** Codes filières Digital pour import EDT (chef de pôle) */
export type DigitalFiliereCode = 'ID' | 'DEV' | 'DD';

/** Ligne du modèle CSV emploi du temps */
export interface EdtCsvRow {
  filiereCode: DigitalFiliereCode;
  groupeCode: string;
  jour: string;
  creneau: string;
  module: string;
  formateur: string;
  /** Optionnel — prioritaire pour relier la séance au compte formateur */
  formateurEmail?: string;
  salle: string;
  type?: SessionType;
}

export interface EdtScheduleBlock {
  id: string;
  day: number;
  startCol: number;
  endCol: number;
  module: string;
  formateur: string;
  salle: string;
  highlight?: boolean;
  formateurId?: string;
  /** Ajout ou correction manuelle par le chef de pôle (après import) */
  manual?: boolean;
}

export type EdtScheduleStatus = 'draft' | 'published';

/** Emploi du temps hebdomadaire d'une classe (brouillon ou publié par le chef de pôle) */
export interface EdtScheduleRecord {
  id: string;
  poleId: string;
  filiereCode: DigitalFiliereCode;
  groupeId: string;
  groupeCode: string;
  weekStart: string;
  blocks: EdtScheduleBlock[];
  meta: {
    groupe: string;
    annee?: '1' | '2';
    masseHoraire?: string;
  };
  /** Absent sur d'anciennes données : considéré publié */
  status?: EdtScheduleStatus;
  importedAt: Date;
  importedBy: string;
  updatedAt: Date;
  publishedAt?: Date;
  publishedBy?: string;
}
