import XLSX from 'xlsx-js-style';
import { applyEdtGridSheetTheme } from './edtExcelStyles';
import {
  buildEdtMeta,
  DEFAULT_EDT_META,
  EDT_COLUMNS,
  EDT_DAYS,
  EDT_ROW_LABELS,
  getCellValue,
  getDayRowSegments,
  type EdtBlock,
  type EdtMeta,
  type EdtRowKind,
} from './edtTimetable';

function segmentCellValue(
  day: number,
  blocks: EdtBlock[],
  row: EdtRowKind,
  colIndex: number
): string {
  const segments = getDayRowSegments(day, blocks);
  let c = 0;
  for (const seg of segments) {
    if (seg.kind === 'break') {
      if (c === colIndex) return '';
      c += 1;
      continue;
    }
    const span = seg.kind === 'block' ? seg.colSpan : 1;
    if (colIndex >= c && colIndex < c + span) {
      if (seg.kind === 'block') return getCellValue(seg.block, row);
      return '';
    }
    c += span;
  }
  return '';
}

export function exportEdtToExcel(
  blocks: EdtBlock[],
  meta: EdtMeta = DEFAULT_EDT_META,
  periodLabel: string
): void {
  const exportMeta = buildEdtMeta(blocks, meta);
  const rows: (string | number)[][] = [];

  rows.push([exportMeta.institution, '', exportMeta.title]);
  rows.push(['', '', `PÉRIODE : ${periodLabel}`]);
  rows.push([]);
  rows.push([
    `Année de Formation : ${exportMeta.anneeFormation}`,
    '',
    `MASSE HORAIRE/SEMAINE : ${exportMeta.masseHoraire}`,
  ]);
  rows.push([`Groupe : ${exportMeta.groupe}`, '', `NIVEAU : ${exportMeta.niveau || '—'}`]);
  rows.push([
    '',
    '',
    exportMeta.annee === '2' ? '☑ 2ème Année' : '☑ 1ère Année',
  ]);
  rows.push([]);

  const headerRow = ['', '', ...EDT_COLUMNS.map((c) => c.label)];
  rows.push(headerRow);

  EDT_DAYS.forEach((day, dayIndex) => {
    EDT_ROW_LABELS.forEach((rowKind, rowIdx) => {
      const line: string[] = [];
      line.push(rowIdx === 0 ? day : '');
      line.push(rowKind);
      EDT_COLUMNS.forEach((_, colIdx) => {
        line.push(segmentCellValue(dayIndex, blocks, rowKind, colIdx));
      });
      rows.push(line);
    });
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);
  applyEdtGridSheetTheme(ws);
  ws['!cols'] = [{ wch: 14 }, { wch: 12 }, ...EDT_COLUMNS.map(() => ({ wch: 22 }))];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Emploi du temps');
  XLSX.writeFile(wb, `EDT_${meta.groupe}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
