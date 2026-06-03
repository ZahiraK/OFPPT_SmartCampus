import type { Demande, ReclamationTarget } from '@/types';

const EDITABLE_TARGETS = new Set<ReclamationTarget>(['cc1', 'cc2', 'cc3', 'efm']);

export type NotesEditFocusField = 'cc1' | 'cc2' | 'cc3' | 'efm';

export interface FormateurNotesEditContext {
  groupeId: string;
  moduleCode: string;
  anneeFormation: 1 | 2;
  stagiaireId: string;
  field?: NotesEditFocusField;
}

export function reclamationTargetToEditField(
  target: ReclamationTarget
): NotesEditFocusField | undefined {
  if (EDITABLE_TARGETS.has(target)) return target as NotesEditFocusField;
  return undefined;
}

export function buildFormateurNotesEditUrl(
  demande: Demande
): string | null {
  const meta = demande.gradeReclamation;
  if (!meta || !demande.groupeId) return null;

  const params = new URLSearchParams({
    groupe: demande.groupeId,
    module: meta.moduleCode,
    annee: String(meta.anneeFormation),
    stagiaire: demande.stagiaireId,
    edit: '1',
  });

  const field = reclamationTargetToEditField(meta.target);
  if (field) params.set('field', field);

  return `/formateur/notes?${params.toString()}`;
}

export function parseFormateurNotesSearchParams(
  params: URLSearchParams
): Partial<FormateurNotesEditContext> & { edit?: boolean } | null {
  const module = params.get('module');
  const groupe = params.get('groupe');
  const stagiaire = params.get('stagiaire');
  if (!module && !groupe && !stagiaire) return null;

  const anneeRaw = params.get('annee');
  const anneeFormation =
    anneeRaw === '1' ? 1 : anneeRaw === '2' ? 2 : undefined;

  const fieldRaw = params.get('field');
  const field =
    fieldRaw === 'cc1' ||
    fieldRaw === 'cc2' ||
    fieldRaw === 'cc3' ||
    fieldRaw === 'efm'
      ? fieldRaw
      : undefined;

  return {
    groupeId: groupe ?? undefined,
    moduleCode: module ?? undefined,
    anneeFormation,
    stagiaireId: stagiaire ?? undefined,
    field,
    edit: params.get('edit') === '1',
  };
}
