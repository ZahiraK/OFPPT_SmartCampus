import { STUDENT_PHOTO_URLS } from 'virtual:student-photos';

const PHOTO_EXT_TRY = ['.jpg', '.jpeg', '.png', '.webp', '.avif'] as const;

/** URL publique `/photos/{id}.{ext}` si présente dans le dossier projet `photos/` */
export function getStudentPhotoUrl(studentId: string): string | undefined {
  return STUDENT_PHOTO_URLS[studentId];
}

export function listStudentIdsWithPhotos(): string[] {
  return Object.keys(STUDENT_PHOTO_URLS);
}

/** Associe les fichiers `photos/stag-XXX.*` aux élèves (scan d’absence, avatars) */
export function attachStudentPhotos<T extends { id: string; photoURL?: string }>(
  students: T[]
): T[] {
  return students.map((s) => {
    const url = getStudentPhotoUrl(s.id);
    if (!url) return s;
    return { ...s, photoURL: url };
  });
}

/** Extensions testées côté scripts Node (importStudents, upload-photos) */
export const STUDENT_PHOTO_EXTENSIONS = PHOTO_EXT_TRY;
