import { MODULE_CATALOG } from './constants';
import {
  DEMO_FORMATEURS,
  DIGITAL_FILIERES,
  getGroupeById,
  listDigitalGroupes,
} from './edtCatalog';
import {
  loadPoleAssignments,
  savePoleAssignments,
  type PoleFormateurAssignment,
} from './poleAssignmentsStorage';

export type { PoleFormateurAssignment };

export function listPoleFormateurs() {
  return [...DEMO_FORMATEURS];
}

export function listPoleAssignmentModules() {
  return MODULE_CATALOG.filter((m) => m.poleId === 'pole-digital' || !m.poleId);
}

export function getAssignments(): PoleFormateurAssignment[] {
  return loadPoleAssignments();
}

export function getAssignmentsForFormateur(formateurId: string): PoleFormateurAssignment[] {
  return loadPoleAssignments().filter((a) => a.formateurId === formateurId);
}

export function getAssignmentForGroupe(groupeId: string): PoleFormateurAssignment | undefined {
  return loadPoleAssignments().find((a) => a.groupeId === groupeId);
}

export function upsertAssignment(
  formateurId: string,
  groupeId: string,
  moduleIds: string[]
): PoleFormateurAssignment {
  const items = loadPoleAssignments();
  const existing = items.find((a) => a.groupeId === groupeId);
  const entry: PoleFormateurAssignment = existing
    ? { ...existing, formateurId, moduleIds }
    : {
        id: `aff-${formateurId}-${groupeId}`,
        formateurId,
        groupeId,
        moduleIds,
      };

  const next = existing
    ? items.map((a) => (a.groupeId === groupeId ? entry : a))
    : [...items, entry];
  savePoleAssignments(next);
  return entry;
}

export function removeAssignmentByGroupe(groupeId: string): boolean {
  const items = loadPoleAssignments();
  const next = items.filter((a) => a.groupeId !== groupeId);
  if (next.length === items.length) return false;
  savePoleAssignments(next);
  return true;
}

export function removeAssignmentsForFormateur(formateurId: string): void {
  savePoleAssignments(loadPoleAssignments().filter((a) => a.formateurId !== formateurId));
}

export function getChefPoleAssignmentStats() {
  const groupes = listDigitalGroupes();
  const assignments = loadPoleAssignments();
  const assignedGroupeIds = new Set(assignments.map((a) => a.groupeId));
  const formateurIds = new Set(assignments.map((a) => a.formateurId));

  const byFiliere = DIGITAL_FILIERES.map((f) => {
    const classes = groupes.filter((g) => g.filiereCode === f.code);
    const assigned = classes.filter((g) => assignedGroupeIds.has(g.groupeId)).length;
    return { code: f.code, label: f.label, total: classes.length, assigned };
  });

  return {
    formateurCount: DEMO_FORMATEURS.length,
    classCount: groupes.length,
    assignedClassCount: assignedGroupeIds.size,
    unassignedClassCount: groupes.length - assignedGroupeIds.size,
    formateursWithClass: formateurIds.size,
    formateursWithoutClass: DEMO_FORMATEURS.length - formateurIds.size,
    byFiliere,
    assignments,
  };
}

/** Démo : Karim → DEVWFS202 si aucune affectation enregistrée */
export function ensureDefaultPoleAssignments(): void {
  if (loadPoleAssignments().length > 0) return;
  savePoleAssignments([
    {
      id: 'aff-form-001-grp-digital-1',
      formateurId: 'form-001',
      groupeId: 'grp-digital-1',
      moduleIds: ['mod-m204', 'mod-m205', 'mod-m207'],
    },
  ]);
}

export function assignmentSummaryLine(a: PoleFormateurAssignment): string {
  const g = getGroupeById(a.groupeId);
  const f = DEMO_FORMATEURS.find((x) => x.id === a.formateurId);
  const modCount = a.moduleIds.length;
  return `${f?.name ?? '—'} → ${g?.name ?? g?.code ?? '—'} (${modCount} module${modCount !== 1 ? 's' : ''})`;
}
