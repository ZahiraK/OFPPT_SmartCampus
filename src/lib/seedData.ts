import {
  doc,
  setDoc,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import { db, isDemoMode } from './firebase';
import { COLLECTIONS } from './constants';
import { getDemoStudents, DEFAULT_GROUPE_DEMO } from './demoFaceData';
import { ATTENDANCE_COLLECTIONS } from '@/services/attendanceService';
import { buildEdtSessionsForFormateur } from './edtSessions';
import type { Session } from '@/types';

const POLES = [
  { id: 'pole-digital', name: 'Digital / AI', color: '#2BAABC', chefId: 'chef-001' },
  { id: 'pole-peche', name: 'Pêche', color: '#1e8fa0', chefId: 'chef-002' },
  { id: 'pole-gestion', name: 'Gestion', color: '#177585', chefId: 'chef-003' },
];

const FILIERES = [
  { id: 'fil-digital-dev', name: 'Développement Digital', poleId: 'pole-digital' },
  { id: 'fil-digital-data', name: 'Data & IA', poleId: 'pole-digital' },
  { id: 'fil-peche-mar', name: 'Mareyage', poleId: 'pole-peche' },
  { id: 'fil-peche-aqu', name: 'Aquaculture', poleId: 'pole-peche' },
  { id: 'fil-gest-compta', name: 'Comptabilité', poleId: 'pole-gestion' },
  { id: 'fil-gest-rh', name: 'Ressources Humaines', poleId: 'pole-gestion' },
];

const STAGIAIRE_NAMES = [
  'Youssef El Amrani',
  'Sara Idrissi',
  'Omar Benjelloun',
  'Nadia Alaoui',
  'Hassan Cherkaoui',
  'Lina Berrada',
  'Mehdi Fassi',
  'Imane Tazi',
  'Rachid Ouazzani',
  'Kawtar El Fassi',
];

export async function seedDatabase(): Promise<{ ok: boolean; message: string }> {
  if (isDemoMode) {
    localStorage.setItem('cmc-seeded', 'true');
    return { ok: true, message: 'Mode démo : données locales actives' };
  }

  const batch = writeBatch(db);

  for (const pole of POLES) {
    batch.set(doc(db, COLLECTIONS.poles, pole.id), pole);
  }

  for (const fil of FILIERES) {
    batch.set(doc(db, COLLECTIONS.filieres, fil.id), fil);
  }

  batch.set(doc(db, COLLECTIONS.groupes, 'grp-digital-1'), {
    id: 'grp-digital-1',
    name: 'Groupe Digital 1',
    filiereId: 'fil-digital-dev',
    poleId: 'pole-digital',
  });

  FILIERES.forEach((fil) => {
    for (let g = 1; g <= 3; g++) {
      const id = `grp-${fil.id}-${g}`;
      batch.set(doc(db, COLLECTIONS.groupes, id), {
        id,
        name: `${fil.name} — Groupe ${g}`,
        filiereId: fil.id,
        poleId: fil.poleId,
      });
    }
  });

  const demoCefs = [
    '2005122400210',
    '2004081300375',
    '2007032100116',
    '2006110600190',
  ];
  STAGIAIRE_NAMES.forEach((name, i) => {
    const id = `stag-${String(i + 1).padStart(3, '0')}`;
    batch.set(doc(db, COLLECTIONS.users, id), {
      uid: id,
      role: 'stagiaire',
      displayName: name,
      email: `${name.split(' ')[0].toLowerCase()}.${name.split(' ')[1]?.toLowerCase() ?? 'cmc'}@cmc.ma`,
      groupeId: i < 4 ? 'grp-digital-1' : 'grp-fil-digital-dev-1',
      filiereId: 'fil-digital-dev',
      poleId: 'pole-digital',
      cef: demoCefs[i] ?? undefined,
      anneeFormation: i === 1 ? 1 : 2,
      filiereLabel: 'Développement Digital',
    });
  });

  const formateurs = [
    { id: 'form-001', name: 'Karim Bennani' },
    { id: 'form-002', name: 'Fatima Zahra' },
    { id: 'form-003', name: 'Ahmed Tazi' },
    { id: 'form-004', name: 'Samira Bennis' },
  ];
  formateurs.forEach((f) => {
    batch.set(doc(db, COLLECTIONS.users, f.id), {
      uid: f.id,
      role: 'formateur',
      displayName: f.name,
      email: `${f.name.split(' ')[0].toLowerCase()}@cmc.ma`,
      poleId: 'pole-digital',
    });
  });

  await batch.commit();

  const sessionsBatch = writeBatch(db);
  const edtSessions: Session[] = [
    ...buildEdtSessionsForFormateur('form-001'),
    ...buildEdtSessionsForFormateur('form-004'),
  ];
  for (const s of edtSessions) {
    sessionsBatch.set(doc(db, COLLECTIONS.sessions, s.id), {
      moduleId: s.moduleId,
      moduleName: s.moduleName,
      formateurId: s.formateurId,
      formateurName: s.formateurName,
      groupeId: s.groupeId,
      salle: s.salle,
      dateTime: Timestamp.fromDate(new Date(s.dateTime)),
      duration: s.duration,
      type: s.type,
      poleId: s.poleId,
    });
  }
  await sessionsBatch.commit();

  const studentsBatch = writeBatch(db);
  for (const s of getDemoStudents()) {
    studentsBatch.set(doc(db, ATTENDANCE_COLLECTIONS.students, s.id), {
      nom: s.nom,
      prenom: s.prenom,
      groupe: s.groupe || DEFAULT_GROUPE_DEMO,
      email: s.email,
      photoURL: s.photoURL ?? '',
      embedding: s.embedding ?? [],
      totalAbsences: s.totalAbsences ?? 0,
      absencesNonJustifiees: s.absencesNonJustifiees ?? 0,
      createdAt: Timestamp.now(),
    });
  }
  await studentsBatch.commit();

  await setDoc(doc(db, COLLECTIONS.demandes, 'd1'), {
    stagiaireId: 'stag-001',
    type: 'Attestation',
    message: "Demande d'attestation de scolarité",
    status: 'processing',
    createdAt: Timestamp.now(),
  });

  localStorage.setItem('cmc-seeded', 'true');
  return { ok: true, message: 'Base Firestore initialisée avec succès' };
}
