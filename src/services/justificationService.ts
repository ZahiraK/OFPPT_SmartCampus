import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
  Timestamp,
} from 'firebase/firestore';
import { db, isDemoMode } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/constants';
import { uploadJustificationFile } from '@/lib/cloudinary';
import { createNotification } from '@/services/notificationService';
import { updatePresenceJustificationStatus } from '@/services/absenceHistoryService';
import { ATTENDANCE_COLLECTIONS } from '@/services/attendanceService';
import type { Justification, JustificationStatus } from '@/types/notifications';

const DEMO_KEY = 'cmc-justifications';

function loadDemo(): Justification[] {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) return JSON.parse(raw) as Justification[];
  } catch {
    /* ignore */
  }
  return [];
}

function saveDemo(list: Justification[]) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(list));
}

function toFirestoreJustification(payload: Justification): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: payload.id,
    stagiaireId: payload.stagiaireId,
    stagiaireName: payload.stagiaireName,
    sessionId: payload.sessionId,
    presenceId: payload.presenceId,
    fileURL: payload.fileURL,
    note: payload.note ?? '',
    status: payload.status,
    createdAt: Timestamp.now(),
  };
  if (payload.moduleName !== undefined) out.moduleName = payload.moduleName;
  return out;
}

export async function submitJustification(input: {
  stagiaireId: string;
  stagiaireName: string;
  sessionId: string;
  presenceId: string;
  moduleName?: string;
  file: File;
  note: string;
}): Promise<string> {
  const fileURL = await uploadJustificationFile(input.file, input.stagiaireId);
  const id = `just-${Date.now()}`;

  const payload: Justification = {
    id,
    stagiaireId: input.stagiaireId,
    stagiaireName: input.stagiaireName,
    sessionId: input.sessionId,
    presenceId: input.presenceId,
    moduleName: input.moduleName,
    fileURL,
    note: input.note,
    status: 'pending',
    createdAt: new Date(),
  };

  if (isDemoMode) {
    saveDemo([payload, ...loadDemo()]);
  } else {
    await setDoc(doc(db, COLLECTIONS.justifications, id), toFirestoreJustification(payload));
  }

  await updatePresenceJustificationStatus(input.presenceId, 'pending');

  await createNotification({
    targetRole: 'gestionnaire',
    type: 'JUSTIFICATION_PENDING',
    title: 'Nouveau justificatif',
    message: `${input.stagiaireName} a déposé un justificatif d'absence.`,
    relatedSessionId: input.sessionId,
    relatedPresenceId: input.presenceId,
    relatedStudentId: input.stagiaireId,
  });

  await createNotification({
    userId: input.stagiaireId,
    type: 'JUSTIFICATION_PENDING',
    title: 'Justificatif envoyé',
    message: 'Votre justificatif est en attente de validation par le gestionnaire.',
    relatedPresenceId: input.presenceId,
  });

  return id;
}

export async function fetchPendingJustifications(): Promise<Justification[]> {
  if (isDemoMode) {
    return loadDemo()
      .filter((j) => j.status === 'pending')
      .map((j) => ({ ...j, createdAt: new Date(j.createdAt) }));
  }

  const snap = await getDocs(
    query(collection(db, COLLECTIONS.justifications), where('status', '==', 'pending'))
  );
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      stagiaireId: data.stagiaireId,
      stagiaireName: data.stagiaireName,
      sessionId: data.sessionId,
      presenceId: data.presenceId,
      moduleName: data.moduleName,
      fileURL: data.fileURL,
      note: data.note,
      status: data.status,
      createdAt: data.createdAt?.toDate?.() ?? new Date(),
    } as Justification;
  });
}

export async function reviewJustification(
  id: string,
  status: Exclude<JustificationStatus, 'pending'>,
  reviewerId: string,
  reviewNote?: string
): Promise<void> {
  const demo = isDemoMode;
  let record: Justification | undefined;

  if (demo) {
    const list = loadDemo();
    const i = list.findIndex((j) => j.id === id);
    if (i === -1) return;
    record = {
      ...list[i]!,
      status,
      reviewedBy: reviewerId,
      reviewedAt: new Date(),
      reviewNote,
    };
    list[i] = record;
    saveDemo(list);
  } else {
    const ref = doc(db, COLLECTIONS.justifications, id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      record = { id: snap.id, ...snap.data() } as Justification;
    }
    await updateDoc(ref, {
      status,
      reviewedBy: reviewerId,
      reviewedAt: Timestamp.now(),
      reviewNote: reviewNote ?? '',
    });
  }

  if (!record) return;

  await updatePresenceJustificationStatus(record.presenceId, status);

  const approved = status === 'approved';

  if (approved) {
    if (isDemoMode) {
      const key = 'cmc-students-demo';
      const raw = localStorage.getItem(key);
      if (raw) {
        const list = JSON.parse(raw) as { id: string; absencesNonJustifiees?: number }[];
        const i = list.findIndex((s) => s.id === record.stagiaireId);
        if (i >= 0 && (list[i]!.absencesNonJustifiees ?? 0) > 0) {
          list[i]!.absencesNonJustifiees = (list[i]!.absencesNonJustifiees ?? 1) - 1;
          localStorage.setItem(key, JSON.stringify(list));
        }
      }
    } else {
      const sRef = doc(db, ATTENDANCE_COLLECTIONS.students, record.stagiaireId);
      const sSnap = await getDoc(sRef);
      if (sSnap.exists()) {
        const n = Math.max(0, (sSnap.data().absencesNonJustifiees ?? 0) - 1);
        await updateDoc(sRef, { absencesNonJustifiees: n });
      }
    }
  }
  await createNotification({
    userId: record.stagiaireId,
    type: approved ? 'JUSTIFICATION_APPROVED' : 'JUSTIFICATION_REJECTED',
    title: approved ? 'Justificatif accepté' : 'Justificatif refusé',
    message: approved
      ? 'Votre absence a été justifiée.'
      : `Justificatif refusé${reviewNote ? ` : ${reviewNote}` : ''}.`,
    relatedPresenceId: record.presenceId,
  });
}
