import { useAuthStore } from '@/store/authStore';
import { useEstablishmentStore } from '@/store/establishmentStore';
import type { EstablishmentId, Role } from '@/types';

/** Rôle qui gère les EDT (chef de pôle CMC, gestionnaire OFPPT) */
export function getEdtManagerRole(establishmentId: EstablishmentId): Role {
  return establishmentId === 'ofppt' ? 'gestionnaire' : 'chefpole';
}

export function getEdtManagerBasePath(establishmentId: EstablishmentId): string {
  return establishmentId === 'ofppt' ? '/gestionnaire' : '/chefpole';
}

export function resolveEdtEstablishmentId(explicit?: EstablishmentId): EstablishmentId {
  if (explicit) return explicit;
  const user = useAuthStore.getState().user;
  if (user?.establishmentId) return user.establishmentId;
  const stored = useEstablishmentStore.getState().establishmentId;
  return stored ?? 'cmc';
}

export function edtSchedulesStorageKey(establishmentId?: EstablishmentId): string {
  return `${resolveEdtEstablishmentId(establishmentId)}-edt-schedules`;
}

export function edtSessionsStorageKey(establishmentId?: EstablishmentId): string {
  return `${resolveEdtEstablishmentId(establishmentId)}-edt-sessions`;
}

export function edtGroupesExtraStorageKey(establishmentId?: EstablishmentId): string {
  return `${resolveEdtEstablishmentId(establishmentId)}-edt-groupes-extra`;
}

export function edtAssignmentsStorageKey(establishmentId?: EstablishmentId): string {
  return `${resolveEdtEstablishmentId(establishmentId)}-edt-formateur-assignments`;
}

export function edtSundayReminderStorageKey(establishmentId?: EstablishmentId): string {
  return `${resolveEdtEstablishmentId(establishmentId)}-edt-sunday-reminder-week`;
}
