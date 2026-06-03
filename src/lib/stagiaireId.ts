import type { User } from '@/types';

/** Id utilisé pour présences, absences et notifications (students/stag-XXX) */
export function resolveStagiaireId(user: User | null | undefined): string {
  if (!user) return '';
  return user.stagiaireId ?? user.uid;
}
