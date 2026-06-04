import XLSX from 'xlsx-js-style';
import { applyEdtGridSheetTheme, applyModeEmploiTheme } from './edtExcelStyles';
import type { DigitalGroupeDef } from './edtCatalog';
import { getGroupeByCode, listDigitalGroupes } from './edtCatalog';
import type { ParseEdtImportResult } from './edtImportParse';
import { cellStr, EDT_TEMPLATE_EXAMPLE_ROWS } from './edtImportParse';
import type { DigitalFiliereCode, EdtCsvRow } from '@/types';
import {
  EDT_COLUMNS,
  EDT_DAYS,
  EDT_ROW_LABELS,
  EDT_SLOT_COLS,
  getCellValue,
  getDayRowSegments,
  parseEdtCreneau,
  parseEdtDay,
  type EdtBlock,
  type EdtRowKind,
} from './edtTimetable';

/** Colonnes Excel (C=2) alignées sur exportEdtToExcel */
const DATA_COL_START = 2;

const SLOT_BY_EDT_COL_INDEX: number[] = EDT_COLUMNS.map((col) => {
  if (col.type === 'break') return -1;
  if (col.id === 's1') return EDT_SLOT_COLS.S1;
  if (col.id === 's2') return EDT_SLOT_COLS.S2;
  if (col.id === 's3') return EDT_SLOT_COLS.S3;
  return EDT_SLOT_COLS.S4;
});

function creneauLabel(startCol: number, endCol: number): string {
  const inv: Record<number, string> = {
    [EDT_SLOT_COLS.S1]: 'S1',
    [EDT_SLOT_COLS.S2]: 'S2',
    [EDT_SLOT_COLS.S3]: 'S3',
    [EDT_SLOT_COLS.S4]: 'S4',
  };
  if (startCol === endCol) return inv[startCol] ?? 'S1';
  return `${inv[startCol]}-${inv[endCol]}`;
}

function segmentText(
  day: number,
  blocks: EdtBlock[],
  row: EdtRowKind,
  edtColIndex: number
): string {
  const segments = getDayRowSegments(day, blocks);
  let c = 0;
  for (const seg of segments) {
    if (seg.kind === 'break') {
      if (c === edtColIndex) return '';
      c += 1;
      continue;
    }
    const span = seg.kind === 'block' ? seg.colSpan : 1;
    if (edtColIndex >= c && edtColIndex < c + span) {
      if (seg.kind === 'block') return getCellValue(seg.block, row);
      return '';
    }
    c += span;
  }
  return '';
}

/** Feuille Excel = même grille que l’emploi du temps à l’écran */
export function buildEdtGridSheetAoa(
  groupe: DigitalGroupeDef,
  blocks: EdtBlock[] = []
): unknown[][] {
  const rows: unknown[][] = [];
  rows.push(['OFPPT CMC TTA', '', 'EMPLOI DU TEMPS PAR GROUPE COURS DU JOUR']);
  rows.push(['', '', '']);
  rows.push([
    'Année de Formation : 2025/2026',
    '',
    'MASSE HORAIRE/SEMAINE :',
  ]);
  rows.push([`Groupe : ${groupe.code}`, '', `Filière : ${groupe.filiereCode}`]);
  rows.push(['', '', groupe.annee === '2' ? '2ème année' : '1ère année']);
  rows.push([]);
  rows.push(['', '', ...EDT_COLUMNS.map((c) => c.label)]);

  EDT_DAYS.forEach((day, dayIndex) => {
    EDT_ROW_LABELS.forEach((rowKind, rowIdx) => {
      const line: unknown[] = [];
      line.push(rowIdx === 0 ? day : '');
      line.push(rowKind);
      EDT_COLUMNS.forEach((_, colIdx) => {
        line.push(segmentText(dayIndex, blocks, rowKind, colIdx));
      });
      rows.push(line);
    });
  });

  return rows;
}

function sheetNameForGroupe(code: string): string {
  const s = code.replace(/[\\/*?:\[\]]/g, '').slice(0, 31);
  return s || 'Groupe';
}

function templateBlocksForGroupe(groupeCode: string): EdtBlock[] {
  const blocks: EdtBlock[] = [];
  EDT_TEMPLATE_EXAMPLE_ROWS.filter((r) => r[1] === groupeCode).forEach((row, i) => {
    try {
      const { startCol, endCol } = parseEdtCreneau(row[3]);
      blocks.push({
        id: `tpl-${groupeCode}-${i}`,
        day: parseEdtDay(row[2]),
        startCol,
        endCol,
        module: row[4],
        formateur: row[5],
        salle: row[7],
      });
    } catch {
      /* ignore bad template row */
    }
  });
  return blocks;
}

export function buildEdtGridWorkbook(): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const groupes = listDigitalGroupes();

  const readme: unknown[][] = [
    ['Une feuille = une classe (onglet = code groupe, ex. DEVWFS202)'],
    ['Remplir comme sur l’emploi du temps papier : Module, Formateur, Salle par créneau.'],
  ];
  const readmeWs = XLSX.utils.aoa_to_sheet(readme);
  applyModeEmploiTheme(readmeWs);
  XLSX.utils.book_append_sheet(wb, readmeWs, 'Mode_emploi');

  for (const g of groupes) {
    const blocks = g.code === 'DEVWFS202' ? templateBlocksForGroupe(g.code) : [];
    const ws = XLSX.utils.aoa_to_sheet(buildEdtGridSheetAoa(g, blocks));
    applyEdtGridSheetTheme(ws);
    ws['!cols'] = [{ wch: 14 }, { wch: 12 }, ...EDT_COLUMNS.map(() => ({ wch: 24 }))];
    XLSX.utils.book_append_sheet(wb, ws, sheetNameForGroupe(g.code));
  }

  return wb;
}

function extractGroupeCode(matrix: unknown[][], sheetName: string): string | undefined {
  for (let r = 0; r < Math.min(matrix.length, 12); r++) {
    const row = matrix[r];
    if (!row) continue;
    for (const cell of row) {
      const s = cellStr(cell);
      const m = s.match(/Groupe\s*:\s*(\S+)/i);
      if (m) return m[1].toUpperCase();
    }
  }
  const fromSheet = sheetName.trim().toUpperCase();
  if (getGroupeByCode(fromSheet)) return fromSheet;
  return undefined;
}

function findGridHeaderRow(matrix: unknown[][]): number | null {
  for (let r = 0; r < Math.min(matrix.length, 25); r++) {
    const row = matrix[r];
    if (!row) continue;
    const c2 = cellStr(row[DATA_COL_START]);
    if (c2.includes('08h30') || c2.includes('08:30')) return r;
  }
  return null;
}

function normalizeRowKind(v: string): EdtRowKind | null {
  const s = v.toLowerCase();
  if (s.includes('module')) return 'Module';
  if (s.includes('formateur')) return 'Formateur';
  if (s.includes('salle')) return 'Salle';
  return null;
}

function parseFormateurCell(raw: string): { name: string; email?: string } {
  const emailMatch = raw.match(/[\w.+-]+@[\w.-]+\.\w+/);
  const email = emailMatch?.[0];
  const name = raw.replace(/<[^>]+>/g, '').replace(email ?? '', '').trim() || raw;
  return { name, email };
}

function parseGridSheet(
  matrix: unknown[][],
  sheetName: string
): { rows: EdtCsvRow[]; errors: string[] } {
  const errors: string[] = [];
  const rows: EdtCsvRow[] = [];
  const groupeCode = extractGroupeCode(matrix, sheetName);
  if (!groupeCode) {
    return { rows: [], errors: [`Feuille « ${sheetName} » : groupe introuvable.`] };
  }
  const groupe = getGroupeByCode(groupeCode);
  if (!groupe) {
    return { rows: [], errors: [`Groupe « ${groupeCode} » inconnu.`] };
  }

  const headerRow = findGridHeaderRow(matrix);
  if (headerRow === null) {
    return { rows: [], errors: [] };
  }

  let r = headerRow + 1;
  let currentDay = '';

  while (r < matrix.length) {
    const row = matrix[r];
    if (!row?.length) {
      r += 1;
      continue;
    }

    const dayCell = cellStr(row[0]).toUpperCase();
    const kind = normalizeRowKind(cellStr(row[1]));

    if (dayCell && EDT_DAYS.includes(dayCell as (typeof EDT_DAYS)[number])) {
      currentDay = dayCell;
    }

    if (!kind || !currentDay) {
      r += 1;
      continue;
    }

    if (kind !== 'Module') {
      r += 1;
      continue;
    }

    const moduleRow = row;
    const formateurRow = matrix[r + 1] ?? [];
    const salleRow = matrix[r + 2] ?? [];

    const modules: string[] = [];
    const formateurs: string[] = [];
    const salles: string[] = [];

    for (let c = 0; c < EDT_COLUMNS.length; c++) {
      const excelCol = DATA_COL_START + c;
      modules[c] = cellStr(moduleRow[excelCol]);
      formateurs[c] = cellStr(formateurRow[excelCol]);
      salles[c] = cellStr(salleRow[excelCol]);
    }

    let c = 0;
    while (c < EDT_COLUMNS.length) {
      if (EDT_COLUMNS[c].type === 'break' || SLOT_BY_EDT_COL_INDEX[c] < 0) {
        c += 1;
        continue;
      }

      const module = modules[c];
      if (!module) {
        c += 1;
        continue;
      }

      let endC = c;
      while (
        endC + 1 < EDT_COLUMNS.length &&
        EDT_COLUMNS[endC + 1].type === 'session' &&
        modules[endC + 1] === module &&
        formateurs[endC + 1] === formateurs[c] &&
        salles[endC + 1] === salles[c]
      ) {
        endC += 1;
      }

      // Même module de part et d'autre d'une pause → un seul créneau S1–S2 (5 h)
      if (
        endC + 2 < EDT_COLUMNS.length &&
        EDT_COLUMNS[endC + 1]?.type === 'break' &&
        EDT_COLUMNS[endC + 2]?.type === 'session' &&
        modules[endC + 2] === module &&
        formateurs[endC + 2] === formateurs[c] &&
        salles[endC + 2] === salles[c]
      ) {
        endC += 2;
      }

      const startSlot = SLOT_BY_EDT_COL_INDEX[c];
      const endSlot = SLOT_BY_EDT_COL_INDEX[endC];
      const formateurRaw = formateurs[c] || '';
      const salle = salles[c] || '';

      if (!formateurRaw || !salle) {
        errors.push(
          `${sheetName} ${currentDay} ${creneauLabel(startSlot, endSlot)} : formateur et salle requis.`
        );
        c = endC + 1;
        continue;
      }

      const { name, email } = parseFormateurCell(formateurRaw);

      try {
        parseEdtDay(currentDay);
        parseEdtCreneau(creneauLabel(startSlot, endSlot));
      } catch (e) {
        errors.push(e instanceof Error ? e.message : String(e));
        c = endC + 1;
        continue;
      }

      rows.push({
        filiereCode: groupe.filiereCode as DigitalFiliereCode,
        groupeCode: groupe.code,
        jour: currentDay,
        creneau: creneauLabel(startSlot, endSlot),
        module,
        formateur: name,
        formateurEmail: email,
        salle,
        type: 'présentiel',
      });

      c = endC + 1;
    }

    r += 3;
  }

  return { rows, errors };
}

export function parseEdtGridWorkbook(wb: XLSX.WorkBook): ParseEdtImportResult {
  const skip = new Set(['Mode_emploi', 'LISEZMOI', 'Aide', 'Routage_app']);
  const allRows: EdtCsvRow[] = [];
  const errors: string[] = [];
  let skippedLines = 0;

  for (const name of wb.SheetNames) {
    if (skip.has(name)) continue;
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], {
      header: 1,
      defval: '',
    });
    const { rows, errors: sheetErrors } = parseGridSheet(matrix, name);
    if (rows.length === 0 && sheetErrors.length === 0) {
      skippedLines += 1;
      continue;
    }
    allRows.push(...rows);
    errors.push(...sheetErrors);
  }

  return { rows: allRows, errors, skippedLines };
}

export function isEdtGridWorkbook(wb: XLSX.WorkBook): boolean {
  for (const name of wb.SheetNames) {
    if (name === 'Mode_emploi' || name === 'Saisie') continue;
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], {
      header: 1,
      defval: '',
    });
    if (findGridHeaderRow(matrix) !== null) return true;
  }
  return false;
}
