export type Role = 'stagiaire' | 'formateur' | 'admin' | 'chefpole' | 'gestionnaire';

export interface User {
  uid: string;
  role: Role;
  displayName: string;
  email: string;
  photoURL?: string;
  poleId?: string;
  groupeId?: string;
  filiereId?: string;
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

export interface Demande {
  id: string;
  stagiaireId: string;
  type: string;
  message: string;
  status: 'pending' | 'processing' | 'closed' | 'rejected';
  adminReply?: string;
  createdAt: Date;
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
  description: string;
}

export interface Paiement {
  id: string;
  stagiaireId: string;
  date: Date;
  type: string;
  montant: number;
  status: 'paid' | 'due' | 'pending';
}
