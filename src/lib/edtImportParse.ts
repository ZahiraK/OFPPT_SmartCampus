import type { DigitalFiliereCode, EdtCsvRow } from '@/types';
import { getFiliereByCode, getGroupeByCode } from './edtCatalog';
import { parseEdtDay, parseEdtCreneau } from './edtTimetable';

export const EDT_IMPORT_HEADERS = [
  'filiere_code',
  'groupe_code',
  'jour',
  'creneau',
  'module',
  'formateur',
  'salle',
  'type',
] as const;

/** Lignes d'exemple du modèle (partagées CSV / Excel) */
export const EDT_TEMPLATE_EXAMPLE_ROWS: string[][] = [
  ['DEV', 'DEVWFS202', 'MARDI', 'S1', 'Développer en front-end', 'Karim Bennani', 'SM4', 'présentiel'],
  ['DEV', 'DEVWFS202', 'MARDI', 'S2', 'Développer en front-end', 'Karim Bennani', 'SM4', 'présentiel'],
  [
    'DEV',
    'DEVWFS202',
    'JEUDI',
    'S1-S2',
    'PIE 2 Formation qualifiante',
    'Driss Ech-Chouyakh',
    'salle de cours 2',
    'présentiel',
  ],
  ['ID', 'IDG101', 'LUNDI', 'S3', 'Infographie vectorielle', 'Fatima Zahra', 'Lab A', 'présentiel'],
  ['DD', 'DDG201', 'VENDREDI', 'S1', 'Design UI/UX', 'Ahmed Tazi', 'Studio 1', 'présentiel'],
];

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
      const key = normalizeHeaderCell(cellStr(row[c]));
      if (EDT_IMPORT_HEADERS.includes(key as (typeof EDT_IMPORT_HEADERS)[number])) {
        map[key] = c;
      }
    }
    if (map.filiere_code !== undefined && map.groupe_code !== undefined && map.jour !== undefined) {
      return { headerRow: r, map };
    }
  }
  return null;
}

function parseOneRow(cells: string[], lineLabel: string): { row?: EdtCsvRow; error?: string } {
  const filiereRaw = cellStr(cells[0]);
  const groupeCode = cellStr(cells[1]);
  const jour = cellStr(cells[2]);
  const creneau = cellStr(cells[3]);
  const module = cellStr(cells[4]);
  const formateur = cellStr(cells[5]);
  const salle = cellStr(cells[6]);
  const typeRaw = cellStr(cells[7]);

  if (!filiereRaw && !groupeCode && !module) {
    return {};
  }

  const filiere = getFiliereByCode(filiereRaw);
  if (!filiere) {
    return { error: `${lineLabel} : filière « ${filiereRaw} » invalide (ID, DEV, DD).` };
  }

  const groupe = getGroupeByCode(groupeCode);
  if (!groupe) {
    return { error: `${lineLabel} : groupe « ${groupeCode} » inconnu.` };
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

  return {
    row: {
      filiereCode: filiere.code as DigitalFiliereCode,
      groupeCode: groupe.code,
      jour,
      creneau,
      module,
      formateur,
      salle,
      type: typeRaw ? parseSessionType(typeRaw) : 'présentiel',
    },
  };
}

/** Parse des lignes déjà découpées en cellules (Excel ou CSV) */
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
      errors: ['En-tête introuvable. Utilisez le modèle Excel (colonnes filiere_code, groupe_code, …).'],
      skippedLines: 0,
    };
  }

  const { headerRow, map } = found;
  const col = (key: string) => map[key] ?? -1;

  for (let r = headerRow + 1; r < matrix.length; r++) {
    const raw = matrix[r];
    if (!raw?.length) continue;

    const cells = EDT_IMPORT_HEADERS.map((key) => {
      const idx = col(key);
      return idx >= 0 ? cellStr(raw[idx]) : '';
    });

    if (cells.every((c) => !c)) {
      skippedLines++;
      continue;
    }

    const lineLabel = `Ligne ${r + 1}`;
    const result = parseOneRow(cells, lineLabel);
    if (result.error) {
      errors.push(result.error);
      continue;
    }
    if (result.row) rows.push(result.row);
    else skippedLines++;
  }

  return { rows, errors, skippedLines };
}
