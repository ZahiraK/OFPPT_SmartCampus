import * as XLSX from 'xlsx';
import { DIGITAL_FILIERES, DIGITAL_GROUPES } from './edtCatalog';
import {
  EDT_IMPORT_HEADERS,
  EDT_TEMPLATE_EXAMPLE_ROWS,
  parseEdtMatrix,
  findEdtHeaderMap,
  type ParseEdtImportResult,
} from './edtImportParse';

const SAISIE_SHEET = 'Saisie';
const AIDE_SHEET = 'Aide';
const REF_SHEET = 'Référence';

function buildWorkbook(): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  const saisieRows: unknown[][] = [
    [...EDT_IMPORT_HEADERS],
    ...EDT_TEMPLATE_EXAMPLE_ROWS,
  ];
  const wsSaisie = XLSX.utils.aoa_to_sheet(saisieRows);
  wsSaisie['!cols'] = [
    { wch: 12 },
    { wch: 14 },
    { wch: 10 },
    { wch: 8 },
    { wch: 36 },
    { wch: 22 },
    { wch: 18 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSaisie, SAISIE_SHEET);

  const refRows: unknown[][] = [
    ['Filière', 'Code filière', 'Code groupe', 'Libellé groupe', 'Année'],
    ...DIGITAL_GROUPES.map((g) => {
      const fil = DIGITAL_FILIERES.find((f) => f.code === g.filiereCode);
      return [fil?.label ?? g.filiereCode, g.filiereCode, g.code, g.name, g.annee ?? ''];
    }),
  ];
  const wsRef = XLSX.utils.aoa_to_sheet(refRows);
  wsRef['!cols'] = [{ wch: 28 }, { wch: 12 }, { wch: 14 }, { wch: 22 }, { wch: 8 }];
  XLSX.utils.book_append_sheet(wb, wsRef, REF_SHEET);

  const aideRows: unknown[][] = [
    ['Modèle emploi du temps — Pôle Digital (CMC)'],
    [''],
    ['1. Remplissez la feuille « Saisie » (une ligne = une séance).'],
    ['2. filiere_code : ID | DEV | DD'],
    ['3. groupe_code : voir feuille « Référence » (ex. DEVWFS202, IDG101)'],
    ['4. jour : LUNDI, MARDI, MERCREDI, JEUDI, VENDREDI, SAMEDI'],
    ['5. creneau : S1, S2, S3, S4 ou plage S1-S2, S2-S3, …'],
    ['6. type : présentiel | online | langues'],
    [''],
    ['Créneaux OFPPT :'],
    ['S1 : 08h30 – 10h50'],
    ['S2 : 11h10 – 13h30'],
    ['S3 : 13h30 – 15h50'],
    ['S4 : 16h10 – 18h30'],
  ];
  const wsAide = XLSX.utils.aoa_to_sheet(aideRows);
  wsAide['!cols'] = [{ wch: 72 }];
  XLSX.utils.book_append_sheet(wb, wsAide, AIDE_SHEET);

  return wb;
}

export function downloadEdtExcelTemplate(): void {
  const wb = buildWorkbook();
  XLSX.writeFile(wb, 'modele-emploi-du-temps-cmc.xlsx');
}

export function parseEdtTemplateExamples(): ParseEdtImportResult {
  return parseEdtMatrix([
    [...EDT_IMPORT_HEADERS],
    ...EDT_TEMPLATE_EXAMPLE_ROWS,
  ]);
}

function pickDataSheet(wb: XLSX.WorkBook): XLSX.WorkSheet | null {
  if (wb.SheetNames.includes(SAISIE_SHEET)) {
    return wb.Sheets[SAISIE_SHEET];
  }
  for (const name of wb.SheetNames) {
    const sheet = wb.Sheets[name];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
    if (findEdtHeaderMap(matrix)) return sheet;
  }
  const first = wb.Sheets[wb.SheetNames[0]];
  return first ?? null;
}

export function parseEdtExcelBuffer(buffer: ArrayBuffer): ParseEdtImportResult {
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheet = pickDataSheet(wb);
  if (!sheet) {
    return { rows: [], errors: ['Feuille Excel vide ou illisible.'], skippedLines: 0 };
  }
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  return parseEdtMatrix(matrix);
}

export async function parseEdtExcelFile(file: File): Promise<ParseEdtImportResult> {
  const buffer = await file.arrayBuffer();
  return parseEdtExcelBuffer(buffer);
}

export function isEdtExcelFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return name.endsWith('.xlsx') || name.endsWith('.xls');
}
