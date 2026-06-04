import { resolveEdtEstablishmentId } from './edtEstablishment';
import { listEdtFilieres, listEdtGroupes } from './edtCatalogScope';
import {
  getEdtWeekSummary,
  getSchedulesForWeek,
  isEdtSchedulePublished,
  weekStartIso,
} from './edtScheduleService';

export function getEdtManagerDashboardStats(establishmentId = resolveEdtEstablishmentId()) {
  const weekStart = weekStartIso(new Date());
  const groupes = listEdtGroupes(establishmentId);
  const filieres = listEdtFilieres(establishmentId);
  const summary = getEdtWeekSummary(weekStart, groupes.length);
  const schedules = getSchedulesForWeek(weekStart);

  const filiereChart = filieres.map((f) => {
    const list = groupes.filter((g) => g.filiereCode === f.code);
    const pub = list.filter((g) =>
      schedules.some(
        (s) => s.groupeId === g.groupeId && s.blocks.length > 0 && isEdtSchedulePublished(s)
      )
    ).length;
    return {
      filiere: f.label,
      code: f.code,
      classes: list.length,
      publishedEdt: pub,
    };
  });

  const stagiaireEstimate = groupes.length * 9;

  return {
    weekStart,
    summary,
    filiereChart,
    stagiaireCount: stagiaireEstimate,
    filiereCount: filieres.length,
    classCount: groupes.length,
  };
}

/** @deprecated Préférer getEdtManagerDashboardStats */
export function getChefPoleEdtDashboardStats() {
  return getEdtManagerDashboardStats('cmc');
}
