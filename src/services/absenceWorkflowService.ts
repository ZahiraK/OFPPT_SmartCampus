import {
  collection,
  doc,
  setDoc,
  updateDoc,
  getDoc,
  getDocs,
  query,
  where,
  Timestamp,
} from 'firebase/firestore';
import { db, isDemoMode } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/constants';
import { applyAbsenceRule } from '@/lib/absenceRules';
import { createNotification } from '@/services/notificationService';
import {
  ATTENDANCE_COLLECTIONS,
  fetchStudentsByGroupe,
  saveSessionAttendance,
} from '@/services/attendanceService';
import { getDemoStudents } from '@/lib/demoFaceData';
import { getWeekKey } from '@/lib/weekUtils';
import { fetchSessionById, resolveGroupeForSession } from '@/services/sessionService';
import type { Session } from '@/types';
import type { Student } from '@/types/attendance';

export interface SessionConfirmRow {
  studentId: string;
  name: string;
  present: boolean;
}

const DEMO_PRESENCES = 'cmc-presences-demo';

function loadDemoPresences(): Record<string, unknown>[] {
  try {
    const raw = localStorage.getItem(DEMO_PRESENCES);
    if (raw) return JSON.parse(raw) as Record<string, unknown>[];
  } catch {
    /* ignore */
  }
  return [];
}

function saveDemoPresences(list: Record<string, unknown>[]) {
  localStorage.setItem(DEMO_PRESENCES, JSON.stringify(list));
}

async function fetchStudentById(studentId: string): Promise<Student | null> {
  const list = await fetchStudentsByGroupe('Digital-groupe1');
  const found = list.find((x) => x.id === studentId);
  if (found) return found;
  if (isDemoMode) return null;
  const snap = await getDoc(doc(db, ATTENDANCE_COLLECTIONS.students, studentId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Student;
}

async function updateStudentAbsenceCounters(
  studentId: string,
  justified: boolean
): Promise<Student | null> {
  const s = await fetchStudentById(studentId);
  if (!s) return null;

  const updated: Student = {
    ...s,
    totalAbsences: (s.totalAbsences ?? 0) + 1,
    absencesNonJustifiees: justified
      ? s.absencesNonJustifiees ?? 0
      : (s.absencesNonJustifiees ?? 0) + 1,
  };

  if (isDemoMode) {
    const key = 'cmc-students-demo';
    const raw = localStorage.getItem(key);
    const list = raw ? (JSON.parse(raw) as Student[]) : getDemoStudents();
    const i = list.findIndex((x) => x.id === studentId);
    if (i >= 0) {
      list[i] = updated;
      localStorage.setItem(key, JSON.stringify(list));
    }
    return updated;
  }

  await updateDoc(doc(db, ATTENDANCE_COLLECTIONS.students, studentId), {
    totalAbsences: updated.totalAbsences,
    absencesNonJustifiees: updated.absencesNonJustifiees,
  });
  return updated;
}

async function notifyAbsenceRules(student: Student, session: Session): Promise<void> {
  const rule = applyAbsenceRule(student);

  const module = session.moduleName ?? 'cours';

  if (rule.type === 'CONVOCATION') {
    await createNotification({
      userId: student.id,
      type: 'CONVOCATION',
      title: 'Convocation administration',
      message: `Vous avez atteint ${rule.count} absences non justifiées (${module}). Convocation à l'administration requise.`,
      relatedSessionId: session.id,
      relatedStudentId: student.id,
    });
    await createNotification({
      targetRole: 'admin',
      type: 'CONVOCATION',
      title: 'Convocation stagiaire',
      message: `${student.prenom} ${student.nom} : ${rule.count} absences — convocation à planifier.`,
      relatedSessionId: session.id,
      relatedStudentId: student.id,
    });
    return;
  }

  if (rule.type === 'WARNING') {
    await createNotification({
      userId: student.id,
      type: 'WARNING',
      title: 'Avertissement absence',
      message: `Attention : ${rule.count} absences non justifiées (${module}). Justifiez-vous dans l'application.`,
      relatedSessionId: session.id,
      relatedStudentId: student.id,
    });
    return;
  }

  await createNotification({
    userId: student.id,
    type: 'ABSENCE',
    title: 'Absence enregistrée',
    message: `Absence pour ${module}. Déposez un justificatif dans Présence → Justificatif.`,
    relatedSessionId: session.id,
    relatedStudentId: student.id,
  });
}

export async function confirmSessionAttendance(
  sessionId: string,
  rows: SessionConfirmRow[],
  method: 'facial' | 'manual' = 'facial'
): Promise<{ present: number; absent: number }> {
  const session = await fetchSessionById(sessionId);
  if (!session) throw new Error('Séance introuvable');

  const moduleName = session.moduleName ?? session.moduleId;
  const sessionDate = new Date(session.dateTime);
  const weekKey = getWeekKey(sessionDate);
  const groupe = resolveGroupeForSession(session);
  let present = 0;
  let absent = 0;

  for (const row of rows) {
    const status = row.present ? 'present' : 'absent';
    const detectedBy = method === 'facial' ? 'camera' : 'manuel';
    await saveSessionAttendance(sessionId, row.studentId, status, undefined, detectedBy);

    const presenceId = `${sessionId}_${row.studentId}`;
    const presencePayload = {
      stagiaireId: row.studentId,
      stagiaireName: row.name,
      sessionId,
      moduleName,
      status: row.present ? 'présent' : 'absent',
      method: method === 'facial' ? 'facial' : 'manual',
      timestamp: Timestamp.now(),
      confirmedAt: Timestamp.now(),
      sessionDate: Timestamp.fromDate(sessionDate),
      weekKey,
      groupe,
      groupeId: session.groupeId,
      poleId: session.poleId,
      justificationStatus: row.present ? 'n/a' : 'none',
    };

    if (isDemoMode) {
      const list = loadDemoPresences().filter((p) => p.presenceId !== presenceId);
      list.unshift({ ...presencePayload, id: presenceId, presenceId });
      saveDemoPresences(list);
    } else {
      await setDoc(doc(db, COLLECTIONS.presences, presenceId), presencePayload);
    }

    if (row.present) {
      present++;
    } else {
      absent++;
      const before = await fetchStudentById(row.studentId);
      if (before) await notifyAbsenceRules(before, session);
      await updateStudentAbsenceCounters(row.studentId, false);
    }
  }

  return { present, absent };
}

export async function fetchPresencesForStagiaire(stagiaireId: string) {
  if (isDemoMode) {
    return loadDemoPresences()
      .filter((p) => p.stagiaireId === stagiaireId)
      .map((p) => ({
        id: String(p.id ?? p.presenceId),
        stagiaireId: String(p.stagiaireId),
        sessionId: String(p.sessionId),
        moduleName: p.moduleName as string | undefined,
        status: p.status as 'présent' | 'absent',
        method: (p.method as 'facial' | 'code' | 'manual') ?? 'facial',
        timestamp: new Date(p.timestamp as string),
      }));
  }

  const snap = await getDocs(
    query(collection(db, COLLECTIONS.presences), where('stagiaireId', '==', stagiaireId))
  );
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      stagiaireId: data.stagiaireId,
      sessionId: data.sessionId,
      moduleName: data.moduleName,
      status: data.status,
      method: data.method,
      timestamp: data.timestamp?.toDate?.() ?? new Date(),
    };
  });
}
