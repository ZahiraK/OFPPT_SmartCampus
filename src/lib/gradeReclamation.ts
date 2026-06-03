import { formatMoyenne } from '@/lib/grades';
import { normalizeModuleGrade } from '@/lib/moduleGrades';
import type {
  Demande,
  GradeReclamationMeta,
  GradeReclamationSnapshot,
  ModuleGrade,
  ReclamationTarget,
} from '@/types';

export const RECLAMATION_TARGETS: { value: ReclamationTarget; label: string }[] = [
  { value: 'cc1', label: 'Contrôle continu 1 (CC1)' },
  { value: 'cc2', label: 'Contrôle continu 2 (CC2)' },
  { value: 'cc3', label: 'Contrôle continu 3 (CC3)' },
  { value: 'efm', label: 'Examen fin de module (EFM)' },
  { value: 'moyenne_controles', label: 'Moyenne des contrôles' },
  { value: 'moyenne_module', label: 'Moyenne du module' },
  { value: 'autre', label: 'Autre (préciser dans le motif)' },
];

export const DEMANDE_STATUS_LABELS: Record<Demande['status'], string> = {
  pending: 'En attente',
  processing: 'En cours de traitement',
  closed: 'Clôturée',
  rejected: 'Refusée',
};

export function reclamationTargetLabel(target: ReclamationTarget): string {
  return RECLAMATION_TARGETS.find((t) => t.value === target)?.label ?? target;
}

export function buildGradeReclamationSnapshot(g: ModuleGrade): GradeReclamationSnapshot {
  const grade = normalizeModuleGrade(g);
  const fmt = (v: number | null, absent?: boolean) =>
    absent ? 'Absent' : v !== null ? `${v}/20` : '—';
  const fmtEfm = (v: number | null, absent?: boolean) =>
    absent ? 'Absent' : v !== null ? `${v}/40` : '—';
  return {
    cc1: fmt(grade.cc1, grade.cc1Absent),
    cc2: fmt(grade.cc2, grade.cc2Absent),
    cc3: fmt(grade.cc3, grade.cc3Absent),
    efm: fmtEfm(grade.efm, grade.efmAbsent),
    moyenneControles: formatMoyenne(grade.moyenneControles) + '/20',
    moyenneModule: formatMoyenne(grade.moyenneModule) + '/20',
  };
}

export function buildGradeReclamationMeta(
  grade: ModuleGrade,
  target: ReclamationTarget
): GradeReclamationMeta {
  const g = normalizeModuleGrade(grade);
  return {
    gradeId: g.id ?? `${g.stagiaireId}_${g.moduleCode}_a${g.anneeFormation ?? 2}`,
    moduleCode: g.moduleCode,
    moduleName: g.moduleName,
    academicYear: g.academicYear,
    anneeFormation: g.anneeFormation ?? 2,
    target,
    snapshot: buildGradeReclamationSnapshot(g),
  };
}

export function buildReclamationMessage(
  grade: ModuleGrade,
  target: ReclamationTarget,
  motif: string
): string {
  const g = normalizeModuleGrade(grade);
  const snap = buildGradeReclamationSnapshot(g);
  const targetLabel = reclamationTargetLabel(target);
  return (
    `Réclamation de note — ${g.moduleCode} (${g.moduleName})\n` +
    `Année : ${g.academicYear} · Élément contesté : ${targetLabel}\n\n` +
    `Notes enregistrées au moment de la demande :\n` +
    `· CC1 : ${snap.cc1} · CC2 : ${snap.cc2} · CC3 : ${snap.cc3}\n` +
    `· EFM : ${snap.efm}\n` +
    `· Moyenne CC : ${snap.moyenneControles} · Moyenne module : ${snap.moyenneModule}\n\n` +
    `Motif :\n${motif.trim()}`
  );
}

/** @deprecated Préremplissage URL — préférer GradeReclamationModal */
export function buildReclamationMessagePrefill(g: ModuleGrade): string {
  return buildReclamationMessage(g, 'autre', '');
}

export function hasPendingGradeReclamation(
  demandes: Demande[],
  gradeId: string
): boolean {
  return demandes.some(
    (d) =>
      d.type === 'Réclamation' &&
      d.status === 'pending' &&
      d.gradeReclamation?.gradeId === gradeId
  );
}

export function formatGradeReclamationSummary(meta: GradeReclamationMeta): string {
  return `${meta.moduleCode} — ${reclamationTargetLabel(meta.target)}`;
}
