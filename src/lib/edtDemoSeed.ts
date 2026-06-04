import { DEMO_GROUPE_ID } from './constants';
import {
  EDT_IMPORT_HEADERS,
  EDT_TEMPLATE_EXAMPLE_ROWS,
  parseEdtMatrix,
} from './edtImportParse';
import {
  getScheduleForGroupe,
  importEdtFromCsvRows,
  publishEdtForWeek,
  weekStartIso,
} from './edtScheduleService';

/** Import + publie un EDT démo pour la semaine courante si le groupe stagiaire n’a rien de publié */
export function ensurePublishedEdtForDemoWeek(): void {
  const weekStart = weekStartIso(new Date());
  if (getScheduleForGroupe(DEMO_GROUPE_ID, weekStart)) return;

  const map = Object.fromEntries(EDT_IMPORT_HEADERS.map((key, i) => [key, i]));
  const matrix: unknown[][] = [
    [...EDT_IMPORT_HEADERS],
    ...EDT_TEMPLATE_EXAMPLE_ROWS.map((row) => [...row]),
  ];
  const { rows } = parseEdtMatrix(matrix, { headerRow: 0, map });
  if (rows.length === 0) return;

  importEdtFromCsvRows(rows, new Date(`${weekStart}T12:00:00`), 'demo-seed', {
    merge: true,
  });
  publishEdtForWeek(weekStart, 'demo-seed', { silent: true });
}
