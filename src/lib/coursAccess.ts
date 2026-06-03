import type { CoursFile, User } from '@/types';

export function canStagiaireViewCours(file: CoursFile, user: User): boolean {
  if (file.poleId && user.poleId && file.poleId !== user.poleId) return false;
  if (file.groupeId && user.groupeId && file.groupeId !== user.groupeId) return false;
  if (file.visibility === 'personnel') {
    return file.targetStagiaireId === user.uid;
  }
  return true;
}

export function filterCoursForStagiaire(files: CoursFile[], user: User | null): CoursFile[] {
  if (!user) return [];
  return files.filter((f) => canStagiaireViewCours(f, user));
}
