import {
  collection,
  doc,
  setDoc,
  getDocs,
  updateDoc,
  query,
  where,
  Timestamp,
} from 'firebase/firestore';
import { db, isDemoMode } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/constants';
import type { Role } from '@/types';
import type { AppNotification, NotificationType } from '@/types/notifications';

const DEMO_KEY = 'cmc-notifications';

function loadDemo(): AppNotification[] {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) return JSON.parse(raw) as AppNotification[];
  } catch {
    /* ignore */
  }
  return [];
}

function saveDemo(list: AppNotification[]) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(list));
  window.dispatchEvent(new Event('cmc-notifications-updated'));
}

/** Firestore rejette les champs à `undefined` */
function toFirestorePayload(payload: AppNotification): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: payload.id,
    userId: payload.userId,
    type: payload.type,
    title: payload.title,
    message: payload.message,
    read: payload.read,
    createdAt: Timestamp.now(),
  };
  if (payload.targetRole !== undefined) out.targetRole = payload.targetRole;
  if (payload.relatedSessionId !== undefined) out.relatedSessionId = payload.relatedSessionId;
  if (payload.relatedPresenceId !== undefined) out.relatedPresenceId = payload.relatedPresenceId;
  if (payload.relatedStudentId !== undefined) out.relatedStudentId = payload.relatedStudentId;
  if (payload.linkTo !== undefined) out.linkTo = payload.linkTo;
  return out;
}

export async function createNotification(input: {
  userId?: string;
  targetRole?: Role;
  type: NotificationType;
  title: string;
  message: string;
  relatedSessionId?: string;
  relatedPresenceId?: string;
  relatedStudentId?: string;
  linkTo?: string;
}): Promise<string> {
  const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const payload: AppNotification = {
    id,
    userId: input.userId ?? '',
    targetRole: input.targetRole,
    type: input.type,
    title: input.title,
    message: input.message,
    read: false,
    relatedSessionId: input.relatedSessionId,
    relatedPresenceId: input.relatedPresenceId,
    relatedStudentId: input.relatedStudentId,
    linkTo: input.linkTo,
    createdAt: new Date(),
  };

  if (isDemoMode) {
    saveDemo([payload, ...loadDemo()]);
    return id;
  }

  await setDoc(doc(db, COLLECTIONS.notifications, id), toFirestorePayload(payload));
  return id;
}

function recipientUserIds(userId: string, stagiaireId?: string): string[] {
  const ids = new Set<string>([userId]);
  if (stagiaireId && stagiaireId !== userId) ids.add(stagiaireId);
  return [...ids];
}

export async function fetchNotificationsForUser(
  userId: string,
  role: Role,
  stagiaireId?: string
): Promise<AppNotification[]> {
  const recipientIds = recipientUserIds(userId, stagiaireId);

  if (isDemoMode) {
    const all = loadDemo();
    return all
      .filter((n) => recipientIds.includes(n.userId) || n.targetRole === role)
      .map((n) => ({ ...n, createdAt: new Date(n.createdAt) }))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  const byUserSnaps = await Promise.all(
    recipientIds.map((id) =>
      getDocs(query(collection(db, COLLECTIONS.notifications), where('userId', '==', id)))
    )
  );
  const byRole = await getDocs(
    query(collection(db, COLLECTIONS.notifications), where('targetRole', '==', role))
  );

  const map = new Map<string, AppNotification>();
  for (const d of [...byUserSnaps.flatMap((s) => s.docs), ...byRole.docs]) {
    const data = d.data();
    map.set(d.id, {
      id: d.id,
      userId: data.userId ?? '',
      targetRole: data.targetRole,
      type: data.type,
      title: data.title,
      message: data.message,
      read: data.read ?? false,
      relatedSessionId: data.relatedSessionId,
      relatedPresenceId: data.relatedPresenceId,
      relatedStudentId: data.relatedStudentId,
      linkTo: data.linkTo,
      createdAt: data.createdAt?.toDate?.() ?? new Date(),
    });
  }

  return [...map.values()].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function markNotificationRead(id: string): Promise<void> {
  if (isDemoMode) {
    saveDemo(loadDemo().map((n) => (n.id === id ? { ...n, read: true } : n)));
    return;
  }
  await updateDoc(doc(db, COLLECTIONS.notifications, id), { read: true });
}

export async function markAllNotificationsRead(
  userId: string,
  role: Role,
  stagiaireId?: string
): Promise<void> {
  const list = await fetchNotificationsForUser(userId, role, stagiaireId);
  if (isDemoMode) {
    const ids = new Set(list.map((n) => n.id));
    saveDemo(loadDemo().map((n) => (ids.has(n.id) ? { ...n, read: true } : n)));
    return;
  }
  await Promise.all(list.filter((n) => !n.read).map((n) => markNotificationRead(n.id)));
}
