/**
 * Génère les deux fichiers Excel d'import démo (notes + EDT).
 * Usage : npm run generate:import-files
 */
import { copyFileSync, mkdirSync, writeFileSync } from 'fs';
import { homedir } from 'os';
import { resolve } from 'path';
import XLSX from 'xlsx';
import { buildJuryDemoEtatIdentityMatrix } from '../src/lib/demoStagiaires';

const ROOT = process.cwd();
const DEMO_DIR = resolve(ROOT, 'public/demo');
const NOTES_NAME = 'import-notes-M205-groupe-digital-1.xlsx';
const EDT_NAME = 'import-edt-cmc.xlsx';
const EDT_SOURCE = 'modele-edt-grille-cmc.xlsx';

const ETAT_COL_WIDTHS = [
  { wch: 16 },
  { wch: 24 },
  { wch: 14 },
  { wch: 12 },
  { wch: 12 },
  { wch: 12 },
  { wch: 14 },
  { wch: 18 },
  { wch: 16 },
];

function writeNotesExcel(outPath: string): void {
  const matrix = buildJuryDemoEtatIdentityMatrix();
  const ws = XLSX.utils.aoa_to_sheet(matrix);
  ws['!cols'] = ETAT_COL_WIDTHS;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  writeFileSync(outPath, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}

function copyEdtTemplate(outPath: string): void {
  const src = resolve(DEMO_DIR, EDT_SOURCE);
  copyFileSync(src, outPath);
}

function main(): void {
  mkdirSync(DEMO_DIR, { recursive: true });
  const notesPath = resolve(DEMO_DIR, NOTES_NAME);
  const edtPath = resolve(DEMO_DIR, EDT_NAME);

  writeNotesExcel(notesPath);
  copyEdtTemplate(edtPath);

  const downloads = resolve(homedir(), 'Downloads');
  mkdirSync(downloads, { recursive: true });
  copyFileSync(notesPath, resolve(downloads, NOTES_NAME));
  copyFileSync(edtPath, resolve(downloads, EDT_NAME));

  console.log('Notes (import formateur):', notesPath);
  console.log('EDT (import chef de pôle):', edtPath);
  console.log('Copies:', resolve(downloads, NOTES_NAME));
  console.log('       ', resolve(downloads, EDT_NAME));
}

main();
