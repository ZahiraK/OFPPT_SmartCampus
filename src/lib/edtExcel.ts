import XLSX from 'xlsx-js-style';
import {
  buildEdtGridWorkbook,
  isEdtGridWorkbook,
  parseEdtGridWorkbook,
} from './edtExcelGrid';
import {
  findEdtHeaderMap,
  parseEdtMatrix,
  type ParseEdtImportResult,
} from './edtImportParse';

const SAISIE_SHEET = 'Saisie';
const SAISIE_FILIERE_SHEETS = ['Saisie_DEV', 'Saisie_ID', 'Saisie_DD'] as const;
const LEGACY_SKIP = new Set([
  'Aide',
  'Filières',
  'Groupes',
  'Formateurs',
  'Routage_app',
  'Mode_emploi',
]);

/** Modèle Excel : une feuille par classe, grille identique à l’EDT affiché dans l’app */
export function buildFullEdtWorkbook(): XLSX.WorkBook {
  return buildEdtGridWorkbook();
}

export function downloadEdtExcelTemplate(): void {
  const wb = buildEdtGridWorkbook();
  XLSX.writeFile(wb, 'modele-edt-grille-cmc.xlsx');
}

export function parseEdtTemplateExamples(): ParseEdtImportResult {
  const wb = buildEdtGridWorkbook();
  const devSheet = wb.Sheets['DEVWFS202'];
  if (!devSheet) {
    return { rows: [], errors: ['Feuille DEVWFS202 introuvable'], skippedLines: 0 };
  }
  return parseEdtGridWorkbook(wb);
}

function mergeParseResults(parts: ParseEdtImportResult[]): ParseEdtImportResult {
  return {
    rows: parts.flatMap((p) => p.rows),
    errors: parts.flatMap((p) => p.errors),
    skippedLines: parts.reduce((n, p) => n + p.skippedLines, 0),
  };
}

function parseLegacySaisieSheets(wb: XLSX.WorkBook): ParseEdtImportResult {
  const sheets: XLSX.WorkSheet[] = [];
  if (wb.SheetNames.includes(SAISIE_SHEET)) {
    sheets.push(wb.Sheets[SAISIE_SHEET]);
  } else {
    for (const name of SAISIE_FILIERE_SHEETS) {
      if (wb.SheetNames.includes(name)) sheets.push(wb.Sheets[name]);
    }
  }
  if (sheets.length === 0) {
    for (const name of wb.SheetNames) {
      if (LEGACY_SKIP.has(name)) continue;
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], {
        header: 1,
        defval: '',
      });
      if (findEdtHeaderMap(matrix)) sheets.push(wb.Sheets[name]);
    }
  }

  if (sheets.length === 0) {
    return {
      rows: [],
      errors: ['Format non reconnu. Utilisez le modèle « emploi du temps » (grille par classe).'],
      skippedLines: 0,
    };
  }

  const parts = sheets.map((sheet) => {
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
    return parseEdtMatrix(matrix);
  });
  return mergeParseResults(parts);
}

export function parseEdtExcelBuffer(buffer: ArrayBuffer): ParseEdtImportResult {
  const wb = XLSX.read(buffer, { type: 'array' });

  if (isEdtGridWorkbook(wb)) {
    const grid = parseEdtGridWorkbook(wb);
    if (grid.rows.length > 0 || grid.errors.length > 0) return grid;
  }

  return parseLegacySaisieSheets(wb);
}

export async function parseEdtExcelFile(file: File): Promise<ParseEdtImportResult> {
  return parseEdtExcelBuffer(await file.arrayBuffer());
}

export function isEdtExcelFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return name.endsWith('.xlsx') || name.endsWith('.xls');
}
