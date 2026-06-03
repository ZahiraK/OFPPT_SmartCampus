import type { Student } from '@/types/attendance';

export function applyAbsenceRule(student: Student) {
  const count = student.absencesNonJustifiees + 1;
  if (count >= 5) return { type: 'CONVOCATION' as const, count };
  if (count >= 3) return { type: 'WARNING' as const, count };
  return { type: 'JUSTIFIER' as const, count };
}
