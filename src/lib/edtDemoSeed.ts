import { getDemoGroupeId } from './constants';
import { resolveEdtEstablishmentId } from './edtEstablishment';
import {
  EDT_IMPORT_HEADERS,
  EDT_TEMPLATE_EXAMPLE_ROWS,
  parseEdtMatrix,
} from './edtImportParse';
import { getEdtGroupeById } from './edtCatalogScope';
import {
  getScheduleForGroupe,
  importEdtFromCsvRows,
  publishEdtForWeek,
  refreshStoredEdtSchedules,
  repairAllStaleDevwfs202InStorage,
  weekStartIso,
} from './edtScheduleService';

/** Import + publie un EDT démo pour la semaine courante si le groupe stagiaire n’a rien de publié */
export function ensurePublishedEdtForDemoWeek(): void {
  const establishmentId = resolveEdtEstablishmentId();
  const weekStart = weekStartIso(new Date());
  const demoGroupeId = getDemoGroupeId(establishmentId);

  if (repairAllStaleDevwfs202InStorage()) return;

  if (getScheduleForGroupe(demoGroupeId, weekStart)) {
    refreshStoredEdtSchedules();
    return;
  }

  const demoGroupe = getEdtGroupeById(demoGroupeId, establishmentId);
  const demoCode = demoGroupe?.code ?? (establishmentId === 'ofppt' ? 'DEVWFS201' : 'DEVWFS202');

  const map = Object.fromEntries(EDT_IMPORT_HEADERS.map((key, i) => [key, i]));
  const matrix: unknown[][] = [
    [...EDT_IMPORT_HEADERS],
    ...EDT_TEMPLATE_EXAMPLE_ROWS.filter((row) => row[1] === demoCode),
  ];
  const { rows } = parseEdtMatrix(matrix, { headerRow: 0, map });
  if (rows.length === 0) return;

  importEdtFromCsvRows(rows, new Date(`${weekStart}T12:00:00`), 'demo-seed', {
    merge: true,
  });
  publishEdtForWeek(weekStart, 'demo-seed', { silent: true, groupeId: demoGroupeId });
  refreshStoredEdtSchedules();
}
