import * as XLSX from 'xlsx';
import { labelAnneeFormation, type ReleveExportMeta } from '@/lib/academicYear';
import { parseCcInput } from '@/lib/grades';
import { moduleGradeStatus } from '@/lib/stagiaireGrades';
import type { ModuleGrade, StagiaireRef } from '@/types';

export type { ReleveExportMeta };

export interface ImportGradeRow {
  cef: string;
  nom?: string;
  prenom?: string;
  nomComplet?: string;
  cc1: number | null;
  cc2: number | null;
  cc3: number | null;
  efm: number | null;
  cc1Absent?: boolean;
  cc2Absent?: boolean;
  cc3Absent?: boolean;
  efmAbsent?: boolean;
}

export type ImportMatchStrategy = 'cef' | 'name' | 'position' | 'mixed' | 'none';

export interface ImportGradesResult {
  fileRowCount: number;
  matchedCount: number;
  matchedStagiaireIds: string[];
  unknownCefs: string[];
  stagiaireIdsWithoutRow: string[];
  matchStrategy: ImportMatchStrategy;
  cefMatchedCount: number;
  nameMatchedCount: number;
  positionMatchedCount: number;
}

export type OfpptImportFormat = 'etat' | 'devowfs' | 'generic';

export interface ParseGradesExcelResult {
  rows: ImportGradeRow[];
  format: OfpptImportFormat;
}

export type GradeRowState = {
  cc1: string;
  cc2: string;
  cc3: string;
  efm: string;
  cc1Absent: boolean;
  cc2Absent: boolean;
  cc3Absent: boolean;
  efmAbsent: boolean;
};

function cellStr(v: unknown): string {
  if (v === null || v === undefined) return '';
  return String(v).trim();
}

/** CEF en Excel peut être nombre ou texte avec espaces */
export function normalizeCef(cef: string): string {
  const s = cellStr(cef);
  if (/^\d+(\.0+)?$/.test(s)) return s.replace(/\.0+$/, '');
  return s.replace(/\s/g, '');
}

function parseCcCell(v: unknown): { value: number | null; absent?: boolean } {
  const s = cellStr(v);
  if (!s) return { value: null };
  const parsed = parseCcInput(s);
  if (parsed === 'absent') return { value: null, absent: true };
  if (parsed === null) return { value: null };
  return { value: parsed };
}

export function normalizePersonName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function mapHeaderLabel(label: string): keyof Record<string, number> | null {
  const l = label.toLowerCase().trim();
  if (l.includes('cef')) return 'cef';
  if (l.includes('nom &') || l.includes('nom et')) return 'nomComplet';
  if (l === 'nom' || l.startsWith('nom ')) return 'nom';
  if (l.includes('prénom') || l.includes('prenom')) return 'prenom';
  if ((l === 'cc1' || l.includes('cc1')) && !l.includes('moyenne')) return 'cc1';
  if ((l === 'cc2' || l.includes('cc2')) && !l.includes('moyenne')) return 'cc2';
  if ((l === 'cc3' || l.includes('cc3')) && !l.includes('moyenne')) return 'cc3';
  if ((l === 'efm' || l.includes('efm')) && !l.includes('moyenne')) return 'efm';
  return null;
}

function findHeaderRow(sheet: XLSX.WorkSheet): { row: number; map: Record<string, number> } {
  const ref = sheet['!ref'];
  if (!ref) return { row: 0, map: {} };
  const range = XLSX.utils.decode_range(ref);
  const maxScan = Math.min(range.s.r + 25, range.e.r);

  for (let r = range.s.r; r <= maxScan; r++) {
    const map: Record<string, number> = {};
    for (let c = range.s.c; c <= range.e.c; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const cell = sheet[addr];
      const label = cellStr(cell?.v);
      if (!label) continue;
      const key = mapHeaderLabel(label);
      if (key) map[key] = c;
    }
    const hasNotesCols =
      map.cc1 !== undefined || map.cc2 !== undefined || map.cc3 !== undefined || map.efm !== undefined;
    const hasIdentity = map.cef !== undefined || map.nom !== undefined || map.nomComplet !== undefined;
    if (hasNotesCols && hasIdentity) {
      return { row: r, map };
    }
  }
  return { row: 0, map: {} };
}

function rowHasNotes(row: ImportGradeRow): boolean {
  return (
    row.cc1 !== null ||
    row.cc2 !== null ||
    row.cc3 !== null ||
    row.efm !== null ||
    !!row.cc1Absent ||
    !!row.cc2Absent ||
    !!row.cc3Absent ||
    !!row.efmAbsent
  );
}

/** Ordre des lignes dans le fichier Etat OFPPT (nom, prénom). */
export function rosterSortOrder(a: StagiaireRef, b: StagiaireRef): number {
  const byNom = `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, 'fr');
  if (byNom !== 0) return byNom;
  return a.cef.localeCompare(b.cef);
}

/**
 * Fichier Etat OFPPT : chaque ligne de notes = un stagiaire du groupe,
 * dans le même ordre (nom, prénom) que la liste exportée par l’autre application.
 */
function mergeEtatImportIntoRows(
  stagiaires: StagiaireRef[],
  imported: ImportGradeRow[],
  prev: Record<string, GradeRowState>
): { rows: Record<string, GradeRowState>; result: ImportGradesResult } {
  const gradeRows = imported.filter(rowHasNotes);
  const roster = [...stagiaires].sort(rosterSortOrder);
  const next = { ...prev };
  const matchedStagiaireIds: string[] = [];
  let cefMatchedCount = 0;
  let positionMatchedCount = 0;
  const usedLine = new Set<number>();

  for (const s of roster) {
    const cef = normalizeCef(s.cef);
    const lineIdx = gradeRows.findIndex(
      (row, i) => !usedLine.has(i) && cef && normalizeCef(row.cef) === cef
    );
    if (lineIdx >= 0) {
      next[s.id] = importRowToGradeRowState(gradeRows[lineIdx]);
      matchedStagiaireIds.push(s.id);
      usedLine.add(lineIdx);
      cefMatchedCount++;
    }
  }

  const rosterLeft = roster.filter((s) => !matchedStagiaireIds.includes(s.id));
  const linesLeft = gradeRows
    .map((row, i) => ({ row, i }))
    .filter(({ i }) => !usedLine.has(i));

  for (let p = 0; p < Math.min(linesLeft.length, rosterLeft.length); p++) {
    const s = rosterLeft[p];
    const { row, i } = linesLeft[p];
    next[s.id] = importRowToGradeRowState(row);
    matchedStagiaireIds.push(s.id);
    usedLine.add(i);
    positionMatchedCount++;
  }

  const matchStrategy: ImportMatchStrategy =
    cefMatchedCount > 0 && positionMatchedCount > 0
      ? 'mixed'
      : cefMatchedCount > 0
        ? 'cef'
        : positionMatchedCount > 0
          ? 'position'
          : 'none';

  return {
    rows: next,
    result: {
      fileRowCount: gradeRows.length,
      matchedCount: matchedStagiaireIds.length,
      matchedStagiaireIds,
      unknownCefs: [],
      stagiaireIdsWithoutRow: roster
        .filter((s) => !matchedStagiaireIds.includes(s.id))
        .map((s) => s.id),
      matchStrategy,
      cefMatchedCount,
      nameMatchedCount: 0,
      positionMatchedCount,
    },
  };
}

function importRowFromSheet(
  sheet: XLSX.WorkSheet,
  r: number,
  map: Record<string, number>
): ImportGradeRow | null {
  const cef =
    map.cef !== undefined
      ? normalizeCef(cellStr(sheet[XLSX.utils.encode_cell({ r, c: map.cef })]?.v))
      : '';
  if (cef.toLowerCase() === 'cef') return null;

  const cc1 =
    map.cc1 !== undefined
      ? parseCcCell(sheet[XLSX.utils.encode_cell({ r, c: map.cc1 })]?.v)
      : { value: null };
  const cc2 =
    map.cc2 !== undefined
      ? parseCcCell(sheet[XLSX.utils.encode_cell({ r, c: map.cc2 })]?.v)
      : { value: null };
  const cc3 =
    map.cc3 !== undefined
      ? parseCcCell(sheet[XLSX.utils.encode_cell({ r, c: map.cc3 })]?.v)
      : { value: null };
  const efmCell =
    map.efm !== undefined
      ? parseCcCell(sheet[XLSX.utils.encode_cell({ r, c: map.efm })]?.v)
      : { value: null as number | null };
  const efm = efmCell.value;

  const hasNote =
    cc1.value !== null ||
    cc2.value !== null ||
    cc3.value !== null ||
    cc1.absent ||
    cc2.absent ||
    cc3.absent ||
    efmCell.absent ||
    efm !== null;
  if (!hasNote && !cef) return null;

  return {
    cef,
    nomComplet:
      map.nomComplet !== undefined
        ? cellStr(sheet[XLSX.utils.encode_cell({ r, c: map.nomComplet })]?.v)
        : undefined,
    nom:
      map.nom !== undefined
        ? cellStr(sheet[XLSX.utils.encode_cell({ r, c: map.nom })]?.v)
        : undefined,
    prenom:
      map.prenom !== undefined
        ? cellStr(sheet[XLSX.utils.encode_cell({ r, c: map.prenom })]?.v)
        : undefined,
    cc1: cc1.value,
    cc2: cc2.value,
    cc3: cc3.value,
    efm,
    cc1Absent: cc1.absent,
    cc2Absent: cc2.absent,
    cc3Absent: cc3.absent,
    efmAbsent: efmCell.absent,
  };
}

function isEtatHeaderMap(map: Record<string, number>): boolean {
  return map.nomComplet !== undefined || (map.cef !== undefined && map.cc1 !== undefined);
}

function inferFormat(sheetName: string, map: Record<string, number>): OfpptImportFormat {
  if (/etat/i.test(sheetName) || isEtatHeaderMap(map)) return 'etat';
  return 'generic';
}

/** Lit un fichier Excel exporté depuis l’app OFPPT (format Etat). */
export async function parseEtatExcel(file: File): Promise<ParseGradesExcelResult> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  let best: { rows: ImportGradeRow[]; format: OfpptImportFormat; etatScore: number } = {
    rows: [],
    format: 'generic',
    etatScore: -1,
  };

  for (const sheetName of wb.SheetNames) {
    const sheet = wb.Sheets[sheetName];
    const { row: headerRow, map } = findHeaderRow(sheet);
    const ref = sheet['!ref'];
    if (!ref) continue;

    const range = XLSX.utils.decode_range(ref);
    const rows: ImportGradeRow[] = [];
    for (let r = headerRow + 1; r <= range.e.r; r++) {
      const row = importRowFromSheet(sheet, r, map);
      if (row) rows.push(row);
    }
    const etatScore =
      (isEtatHeaderMap(map) ? 10 : 0) +
      (/etat/i.test(sheetName) ? 5 : 0) +
      rows.filter(rowHasNotes).length;
    if (etatScore > best.etatScore || (etatScore === best.etatScore && rows.length > best.rows.length)) {
      best = {
        rows,
        format: inferFormat(sheetName, map),
        etatScore,
      };
    }
  }

  return {
    rows: best.rows,
    format: best.rows.length > 0 ? (best.format === 'generic' ? 'etat' : best.format) : 'etat',
  };
}

export async function parseGradesExcel(file: File): Promise<ParseGradesExcelResult> {
  return parseEtatExcel(file);
}

function fieldToDisplay(
  value: number | null,
  absent?: boolean
): { text: string; absent: boolean } {
  if (absent) return { text: 'Absent', absent: true };
  if (value !== null) return { text: String(value), absent: false };
  return { text: '', absent: false };
}

export function importRowToGradeRowState(row: ImportGradeRow): GradeRowState {
  const c1 = fieldToDisplay(row.cc1, row.cc1Absent);
  const c2 = fieldToDisplay(row.cc2, row.cc2Absent);
  const c3 = fieldToDisplay(row.cc3, row.cc3Absent);
  const ef = fieldToDisplay(row.efm, row.efmAbsent);
  return {
    cc1: c1.text,
    cc2: c2.text,
    cc3: c3.text,
    efm: ef.text,
    cc1Absent: c1.absent,
    cc2Absent: c2.absent,
    cc3Absent: c3.absent,
    efmAbsent: ef.absent,
  };
}

/** Applique un import fichier Etat sur la grille du groupe. */
export function mergeImportIntoRows(
  stagiaires: StagiaireRef[],
  imported: ImportGradeRow[],
  prev: Record<string, GradeRowState>
): { rows: Record<string, GradeRowState>; result: ImportGradesResult } {
  return mergeEtatImportIntoRows(stagiaires, imported, prev);
}

export function exportEtatExcel(
  grades: ModuleGrade[],
  stagiaires: StagiaireRef[]
): void {
  const byId = new Map(stagiaires.map((s) => [s.id, s]));
  const rows = grades.map((g) => {
    const s = byId.get(g.stagiaireId);
    const nomComplet = s ? `${s.nom} ${s.prenom}`.trim() : g.cef;
    return {
      Cef: g.cef,
      'Nom & Prénom': nomComplet,
      Cin: s?.cin ?? '',
      'Note CC1/20': g.cc1Absent ? 'Absent' : (g.cc1 ?? ''),
      'Note CC2/20': g.cc2Absent ? 'Absent' : (g.cc2 ?? ''),
      'Note CC3/20': g.cc3Absent ? 'Absent' : (g.cc3 ?? ''),
      'Note EFM /40': g.efmAbsent ? 'Absent' : (g.efm ?? ''),
      'Moyenne Contrôles': g.moyenneControles ?? '',
      'Moyenne Module': g.moyenneModule ?? '',
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Notes');
  XLSX.writeFile(wb, `notes-${grades[0]?.moduleCode ?? 'export'}.xlsx`);
}

export function exportReleveNotesAnnee(
  grades: ModuleGrade[],
  meta: ReleveExportMeta,
  moyenneAnnuelle: string
): void {
  const sorted = [...grades].sort((a, b) => a.moduleCode.localeCompare(b.moduleCode));
  const header: (string | number)[][] = [
    ['RELEVÉ DE NOTES — CMC SmartCampus'],
    [],
    ['CEF', meta.cef],
    ['Nom & Prénom', meta.displayName],
    ['Filière', meta.filiereLabel ?? ''],
    ['Groupe', meta.groupeLabel ?? ''],
    ['Année de formation', labelAnneeFormation(meta.anneeFormation)],
    ['Année scolaire', meta.academicYear],
    [],
    [
      'Code module',
      'Intitulé module',
      'CC1 /20',
      'CC2 /20',
      'CC3 /20',
      'EFM /40',
      'Moy. contrôles /20',
      'Moy. module /20',
      'Statut',
    ],
  ];

  const rows = sorted.map((g) => [
    g.moduleCode,
    g.moduleName,
    g.cc1 ?? '',
    g.cc2Absent ? 'Absent' : (g.cc2 ?? ''),
    g.cc3Absent ? 'Absent' : (g.cc3 ?? ''),
    g.efm ?? '',
    g.moyenneControles ?? '',
    g.moyenneModule ?? '',
    moduleGradeStatus(g) === 'complet' ? 'Complet' : 'En cours',
  ]);

  const footer: (string | number)[][] = [
    [],
    ['Moyenne annuelle /20', '', '', '', '', '', '', moyenneAnnuelle, ''],
    [
      'Modules validés (≥10/20)',
      sorted.filter((g) => g.moyenneModule !== null && g.moyenneModule >= 10).length,
      `/`,
      sorted.filter((g) => g.moyenneModule !== null).length,
      'complets',
    ],
    [],
    ['Document généré le', new Date().toLocaleDateString('fr-FR')],
  ];

  const ws = XLSX.utils.aoa_to_sheet([...header, ...rows, ...footer]);
  ws['!cols'] = [
    { wch: 12 },
    { wch: 36 },
    { wch: 8 },
    { wch: 8 },
    { wch: 8 },
    { wch: 10 },
    { wch: 14 },
    { wch: 14 },
    { wch: 10 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Relevé');
  const anneeSlug = meta.anneeFormation === 1 ? '1ere' : '2eme';
  XLSX.writeFile(
    wb,
    `Releve-notes-${anneeSlug}-annee-${meta.academicYear}-${meta.cef}.xlsx`
  );
}

export function exportStagiairePersonalExcel(
  grades: ModuleGrade[],
  displayName: string
): void {
  if (grades.length === 0) return;
  const rows = grades.map((g) => ({
    Cef: g.cef,
    'Nom & Prénom': displayName,
    'Note CC1/20': g.cc1 ?? '',
    'Note CC2/20': g.cc2Absent ? 'Absent' : (g.cc2 ?? ''),
    'Note CC3/20': g.cc3Absent ? 'Absent' : (g.cc3 ?? ''),
    'Note EFM /40': g.efm ?? '',
    'Moyenne Contrôles': g.moyenneControles ?? '',
    'Moyenne Module': g.moyenneModule ?? '',
    Module: g.moduleCode,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Mes notes');
  XLSX.writeFile(wb, `Mes-notes-${grades[0]?.cef ?? 'export'}.xlsx`);
}

export function exportTemplateExcel(
  stagiaires: StagiaireRef[],
  moduleCode: string,
  moduleName?: string
): void {
  const rows = stagiaires.map((s) => ({
    Cef: s.cef,
    Nom: s.nom,
    Prénom: s.prenom,
    'Note CC1/20': '',
    'Note CC2/20': '',
    'Note CC3/20': '',
    'Note EFM /40': '',
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, moduleCode);
  const slug = moduleName ? `${moduleCode}-${moduleName.slice(0, 24)}` : moduleCode;
  XLSX.writeFile(wb, `saisie-notes-${slug}.xlsx`);
}
