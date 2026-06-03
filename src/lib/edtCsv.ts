import {
  EDT_IMPORT_HEADERS,
  EDT_TEMPLATE_EXAMPLE_ROWS,
  parseEdtMatrix,
  type ParseEdtImportResult,
} from './edtImportParse';

/** @deprecated Préférez le modèle Excel — conservé pour compatibilité */
export function buildEdtCsvTemplate(): string {
  const lines = [
    '# Modèle EDT CMC — Pôle Digital (utilisez de préférence le fichier .xlsx)',
    ...EDT_IMPORT_HEADERS.join(';'),
    ...EDT_TEMPLATE_EXAMPLE_ROWS.map((r) => r.join(';')),
  ];
  return lines.join('\r\n');
}

/** @deprecated */
export function downloadEdtCsvTemplate(): void {
  const blob = new Blob(['\ufeff', buildEdtCsvTemplate()], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'modele-emploi-du-temps-cmc.csv';
  a.click();
  URL.revokeObjectURL(url);
}

function splitCsvLine(line: string): string[] {
  const sep = line.includes(';') ? ';' : ',';
  return line.split(sep).map((c) => c.trim());
}

export type ParseEdtCsvResult = ParseEdtImportResult;

export function parseEdtCsvFile(text: string): ParseEdtCsvResult {
  const normalized = text.replace(/^\uFEFF/, '');
  const lines = normalized.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const matrix: string[][] = [];

  for (const line of lines) {
    if (line.startsWith('#')) continue;
    const lower = line.toLowerCase();
    if (lower.startsWith('filiere_code') || lower.startsWith('filière')) {
      matrix.push(splitCsvLine(line));
      continue;
    }
    matrix.push(splitCsvLine(line));
  }

  return parseEdtMatrix(matrix);
}
