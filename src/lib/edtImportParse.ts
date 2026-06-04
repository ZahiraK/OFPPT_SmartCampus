import type { DigitalFiliereCode, EdtCsvRow } from '@/types';
import { getFiliereByCode, getGroupeByCode, listDigitalGroupes, resolveFormateurId } from './edtCatalog';
import { parseEdtDay, parseEdtCreneau } from './edtTimetable';

/** Colonnes feuille « Saisie » — une ligne = une séance */
export const EDT_IMPORT_HEADERS = [
  'filiere_code',
  'groupe_code',
  'jour',
  'creneau',
  'module',
  'formateur',
  'formateur_email',
  'salle',
  'type',
] as const;

export type EdtImportHeaderKey = (typeof EDT_IMPORT_HEADERS)[number];

/** Lignes d'exemple (routage : filière → groupe → formateur dans l'app) */
export const EDT_TEMPLATE_EXAMPLE_ROWS: string[][] = [
  ['DEV', 'DEVWFS202', 'MARDI', 'S1', 'Développer en front-end', 'Karim Bennani', 'karim.bennani@cmc.ma', 'SM4', 'présentiel'],
  ['DEV', 'DEVWFS202', 'MARDI', 'S2', 'Développer en front-end', 'Karim Bennani', 'karim.bennani@cmc.ma', 'SM4', 'présentiel'],
  [
    'DEV',
    'DEVWFS202',
    'JEUDI',
    'S1-S2',
    'PIE 2 Formation qualifiante',
    'Driss Ech-Chouyakh',
    'driss.ech-chouyakh@cmc.ma',
    'salle de cours 2',
    'présentiel',
  ],
  ['DEV', 'DEVWFS203', 'MERCREDI', 'S3', 'Développement back-end', 'Karim Bennani', 'karim.bennani@cmc.ma', 'Salle B', 'présentiel'],
  ['ID', 'IDG101', 'LUNDI', 'S3', 'Infographie vectorielle', 'Fatima Zahra', 'fatima.zahra@cmc.ma', 'Lab A', 'présentiel'],
  ['ID', 'IDG102', 'MARDI', 'S1', 'PAO avancée', 'Fatima Zahra', 'fatima.zahra@cmc.ma', 'Lab B', 'présentiel'],
  ['DD', 'DDG201', 'VENDREDI', 'S1', 'Design UI/UX', 'Ahmed Tazi', 'ahmed.tazi@cmc.ma', 'Studio 1', 'présentiel'],
  ['DD', 'DDG202', 'JEUDI', 'S2', 'Prototypage interface', 'Ahmed Tazi', 'ahmed.tazi@cmc.ma', 'Studio 2', 'présentiel'],
];

/** Lignes préremplies filière + groupe (à dupliquer ; ignorées à l'import si module vide) */
export function buildEdtPlaceholderRows(): string[][] {
  const rows: string[][] = [];
  let lastFiliere = '';
  for (const g of [...listDigitalGroupes()].sort((a, b) =>
    a.filiereCode.localeCompare(b.filiereCode)
  )) {
    if (g.filiereCode !== lastFiliere) {
      lastFiliere = g.filiereCode;
    }
    rows.push([g.filiereCode, g.code, '', '', '', '', '', '', '']);
  }
  return rows;
}

export interface ParseEdtImportResult {
  rows: EdtCsvRow[];
  errors: string[];
  skippedLines: number;
}

export function cellStr(v: unknown): string {
  if (v === null || v === undefined) return '';
  return String(v).trim();
}

function parseSessionType(raw: string): EdtCsvRow['type'] {
  const s = raw.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  if (s.includes('online') || s.includes('ligne') || s.includes('distance')) return 'online';
  if (s.includes('langue')) return 'langues';
  return 'présentiel';
}

function normalizeHeaderCell(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, '_')
    .trim();
}

/** Repère la ligne d'en-tête et l'index de chaque colonne */
export function findEdtHeaderMap(
  matrix: unknown[][]
): { headerRow: number; map: Record<string, number> } | null {
  for (let r = 0; r < Math.min(matrix.length, 40); r++) {
    const row = matrix[r];
    if (!row?.length) continue;
    const map: Record<string, number> = {};
    for (let c = 0; c < row.length; c++) {
      const label = cellStr(row[c]);
      const key = normalizeHeaderCell(label);
      if (EDT_IMPORT_HEADERS.includes(key as EdtImportHeaderKey)) {
        map[key] = c;
      }
    }
    if (map.filiere_code !== undefined && map.groupe_code !== undefined && map.jour !== undefined) {
      return { headerRow: r, map };
    }
  }
  return null;
}

function cellAt(raw: unknown[], map: Record<string, number>, key: EdtImportHeaderKey): string {
  const idx = map[key];
  if (idx === undefined || idx < 0) return '';
  return cellStr(raw[idx]);
}

function parseOneRow(
  raw: unknown[],
  map: Record<string, number>,
  lineLabel: string
): { row?: EdtCsvRow; error?: string } {
  const filiereRaw = cellAt(raw, map, 'filiere_code');
  if (filiereRaw.startsWith('=') || filiereRaw.startsWith('#')) {
    return {};
  }
  const groupeCode = cellAt(raw, map, 'groupe_code');
  const jour = cellAt(raw, map, 'jour');
  const creneau = cellAt(raw, map, 'creneau');
  const module = cellAt(raw, map, 'module');
  const formateur = cellAt(raw, map, 'formateur');
  const formateurEmail = cellAt(raw, map, 'formateur_email');
  const salle = cellAt(raw, map, 'salle');
  const typeRaw = cellAt(raw, map, 'type');

  if (!filiereRaw && !groupeCode && !module) {
    return {};
  }

  if ((filiereRaw || groupeCode) && !module && !formateur && !salle) {
    return {};
  }

  const filiere = getFiliereByCode(filiereRaw);
  if (!filiere) {
    return { error: `${lineLabel} : filière « ${filiereRaw} » invalide (ID, DEV, DD).` };
  }

  const groupe = getGroupeByCode(groupeCode);
  if (!groupe) {
    return { error: `${lineLabel} : groupe « ${groupeCode} » inconnu (voir feuille Groupes).` };
  }

  if (groupe.filiereCode !== filiere.code) {
    return {
      error: `${lineLabel} : le groupe ${groupeCode} n'appartient pas à la filière ${filiere.code}.`,
    };
  }

  try {
    parseEdtDay(jour);
    parseEdtCreneau(creneau);
  } catch (e) {
    return { error: `${lineLabel} : ${e instanceof Error ? e.message : String(e)}` };
  }

  if (!module || !formateur || !salle) {
    return { error: `${lineLabel} : module, formateur et salle sont obligatoires.` };
  }

  const formateurKey = formateurEmail || formateur;
  if (!resolveFormateurId(formateurKey)) {
    return {
      error: `${lineLabel} : formateur « ${formateur} » non reconnu (voir feuille Formateurs, colonne formateur_email).`,
    };
  }

  return {
    row: {
      filiereCode: filiere.code as DigitalFiliereCode,
      groupeCode: groupe.code,
      jour,
      creneau,
      module,
      formateur,
      formateurEmail: formateurEmail || undefined,
      salle,
      type: typeRaw ? parseSessionType(typeRaw) : 'présentiel',
    },
  };
}

/** Parse des lignes déjà découpées (Excel ou CSV) */
export function parseEdtMatrix(
  matrix: unknown[][],
  header?: { headerRow: number; map: Record<string, number> }
): ParseEdtImportResult {
  const errors: string[] = [];
  const rows: EdtCsvRow[] = [];
  let skippedLines = 0;

  const found = header ?? findEdtHeaderMap(matrix);
  if (!found) {
    return {
      rows: [],
      errors: ['En-tête introuvable. Utilisez le modèle Excel (feuille Saisie ou Saisie_DEV / ID / DD).'],
      skippedLines: 0,
    };
  }

  const { headerRow, map } = found;

  for (let r = headerRow + 1; r < matrix.length; r++) {
    const raw = matrix[r];
    if (!raw?.length) continue;

    const hasAny = EDT_IMPORT_HEADERS.some((key) => cellAt(raw, map, key));
    if (!hasAny) {
      skippedLines++;
      continue;
    }

    const lineLabel = `Ligne ${r + 1}`;
    const result = parseOneRow(raw, map, lineLabel);
    if (result.error) {
      errors.push(result.error);
      continue;
    }
    if (result.row) rows.push(result.row);
    else skippedLines++;
  }

  return { rows, errors, skippedLines };
}
