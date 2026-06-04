import { MODULE_CATALOG } from './constants';
import {
  getEdtPoleId,
  getEdtGroupeById,
  listEdtFilieres,
  listEdtGroupes,
} from './edtCatalogScope';
import { OFPPT_DEMO_FORMATEURS } from './ofpptEdtCatalog';
import { DEMO_FORMATEURS } from './edtCatalog';
import { resolveFormateurAppId } from './formateurIdentity';
import { resolveEdtEstablishmentId } from './edtEstablishment';
import {
  loadPoleAssignments,
  savePoleAssignments,
  type PoleFormateurAssignment,
} from './poleAssignmentsStorage';

export type { PoleFormateurAssignment };

export function listPoleFormateurs() {
  return resolveEdtEstablishmentId() === 'ofppt'
    ? [...OFPPT_DEMO_FORMATEURS]
    : [...DEMO_FORMATEURS];
}

export function listPoleAssignmentModules() {
  const poleId = getEdtPoleId();
  return MODULE_CATALOG.filter((m) => m.poleId === poleId || !m.poleId);
}

export function getAssignments(): PoleFormateurAssignment[] {
  return loadPoleAssignments();
}

export function getAssignmentsForFormateur(
  formateurId: string,
  email?: string
): PoleFormateurAssignment[] {
  const canonical = resolveFormateurAppId(formateurId, email);
  return loadPoleAssignments().filter(
    (a) => a.formateurId === formateurId || a.formateurId === canonical
  );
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
  const est = resolveEdtEstablishmentId();
  const groupes = listEdtGroupes(est);
  const assignments = loadPoleAssignments();
  const assignedGroupeIds = new Set(assignments.map((a) => a.groupeId));
  const formateurIds = new Set(assignments.map((a) => a.formateurId));

  const byFiliere = listEdtFilieres(est).map((f) => {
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
    formateursWithoutClass: listPoleFormateurs().length - formateurIds.size,
    byFiliere,
    assignments,
  };
}

/** Démo : Karim → Groupe Digital 1 si aucune affectation pour ce formateur */
export function ensureFormateurDemoAssignment(formateurId?: string, email?: string): void {
  if (!formateurId) return;
  const canonical = resolveFormateurAppId(formateurId, email);
  const mine = getAssignmentsForFormateur(formateurId, email);
  if (mine.length > 0) return;

  const items = loadPoleAssignments();
  items.push({
    id: 'aff-form-001-grp-digital-1',
    formateurId: canonical,
    groupeId: 'grp-digital-1',
    moduleIds: ['mod-web', 'mod-react', 'mod-db', 'mod-m205'],
  });
  savePoleAssignments(items);
}

/** Démo : Karim → Groupe Digital 1 si aucune affectation enregistrée (chef de pôle) */
export function ensureDefaultPoleAssignments(): void {
  if (loadPoleAssignments().length > 0) return;
  const est = resolveEdtEstablishmentId();
  if (est === 'ofppt') {
    savePoleAssignments([
      {
        id: 'aff-ofppt-001-dev-1',
        formateurId: 'form-ofppt-001',
        groupeId: 'grp-ofppt-dev-1',
        moduleIds: ['mod-m204', 'mod-m205'],
      },
    ]);
    return;
  }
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
  const g = getEdtGroupeById(a.groupeId);
  const f = listPoleFormateurs().find((x) => x.id === a.formateurId);
  const modCount = a.moduleIds.length;
  return `${f?.name ?? '—'} → ${g?.name ?? g?.code ?? '—'} (${modCount} module${modCount !== 1 ? 's' : ''})`;
}
