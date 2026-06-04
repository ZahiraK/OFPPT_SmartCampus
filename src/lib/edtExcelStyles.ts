import XLSX, { type WorkSheet } from 'xlsx-js-style';
import { getEdtColors } from './edtTheme';
import { resolveEdtEstablishmentId } from './edtEstablishment';
import { EDT_COLUMNS, EDT_ROW_LABELS } from './edtTimetable';

const META_HEADER_ROW = 6;
const DATA_START_ROW = 7;
const ROWS_PER_DAY = EDT_ROW_LABELS.length;

function thinBorder(rgb = getEdtColors().neutral200) {
  const side = { style: 'thin' as const, color: { rgb } };
  return { top: side, bottom: side, left: side, right: side };
}

function cellStyle(opts: {
  fill?: string;
  fontColor?: string;
  bold?: boolean;
  size?: number;
  hAlign?: 'left' | 'center' | 'right';
  wrap?: boolean;
}) {
  return {
    font: {
      name: 'Calibri',
      sz: opts.size ?? 10,
      bold: opts.bold ?? false,
      color: { rgb: opts.fontColor ?? getEdtColors().neutral800 },
    },
    fill: { fgColor: { rgb: opts.fill ?? getEdtColors().white } },
    alignment: {
      vertical: 'center' as const,
      horizontal: opts.hAlign ?? 'left',
      wrapText: opts.wrap ?? true,
    },
    border: thinBorder(),
  };
}

function setCell(ws: WorkSheet, r: number, c: number, style: ReturnType<typeof cellStyle>) {
  const addr = XLSX.utils.encode_cell({ r, c });
  const cell = ws[addr];
  if (!cell) return;
  cell.s = style;
}

/** Applique le thème SmartCampus sur une feuille grille EDT */
export function applyEdtGridSheetTheme(ws: WorkSheet): void {
  if (!ws['!ref']) return;
  const colors = getEdtColors(resolveEdtEstablishmentId());
  const range = XLSX.utils.decode_range(ws['!ref']);

  for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (!ws[addr]) continue;

      if (r <= 1) {
        setCell(ws, r, c, cellStyle({
          fill: r === 0 && c === 0 ? colors.primary : colors.primary50,
          fontColor: r === 0 && c === 0 ? colors.white : colors.neutral800,
          bold: c === 0 || c === 2,
          hAlign: c === 2 ? 'center' : 'left',
        }));
        continue;
      }

      if (r >= 2 && r <= 4) {
        setCell(ws, r, c, cellStyle({
          fill: colors.primary50,
          bold: c === 0,
        }));
        continue;
      }

      if (r === META_HEADER_ROW) {
        const isBreak = c >= 2 && EDT_COLUMNS[c - 2]?.type === 'break';
        setCell(ws, r, c, cellStyle({
          fill: isBreak ? colors.neutral200 : colors.primary,
          fontColor: isBreak ? colors.neutral500 : colors.white,
          bold: true,
          hAlign: 'center',
          size: isBreak ? 8 : 9,
        }));
        continue;
      }

      if (r >= DATA_START_ROW) {
        const dataRow = r - DATA_START_ROW;
        const rowInDay = dataRow % ROWS_PER_DAY;
        const isDayCol = c === 0;
        const isKindCol = c === 1;
        const edtCol = c - 2;
        const isBreak =
          edtCol >= 0 && edtCol < EDT_COLUMNS.length && EDT_COLUMNS[edtCol].type === 'break';
        const value = String(ws[addr].v ?? '').trim();
        const hasContent = value.length > 0 && rowInDay === 0;

        if (isDayCol && rowInDay === 0) {
          setCell(ws, r, c, cellStyle({
            fill: colors.primary100,
            bold: true,
            hAlign: 'center',
          }));
        } else if (isKindCol) {
          setCell(ws, r, c, cellStyle({
            fill: colors.neutral100,
            bold: true,
            size: 9,
          }));
        } else if (isBreak) {
          setCell(ws, r, c, cellStyle({
            fill: colors.neutral200,
            hAlign: 'center',
          }));
        } else {
          setCell(ws, r, c, cellStyle({
            fill: hasContent ? colors.primary50 : colors.white,
            hAlign: 'center',
          }));
        }
      }
    }
  }

}

export function applyModeEmploiTheme(ws: WorkSheet): void {
  if (!ws['!ref']) return;
  const colors = getEdtColors(resolveEdtEstablishmentId());
  const range = XLSX.utils.decode_range(ws['!ref']);
  for (let r = range.s.r; r <= range.e.r; r++) {
    setCell(ws, r, 0, cellStyle({
      fill: r === 0 ? colors.primary : colors.white,
      fontColor: r === 0 ? colors.white : colors.neutral800,
      bold: r === 0,
      wrap: true,
    }));
  }
  ws['!cols'] = [{ wch: 72 }];
}
