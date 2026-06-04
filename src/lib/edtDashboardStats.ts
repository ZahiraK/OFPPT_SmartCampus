import { DIGITAL_FILIERES, listDigitalGroupes } from './edtCatalog';
import {
  getEdtWeekSummary,
  getSchedulesForWeek,
  isEdtSchedulePublished,
  weekStartIso,
} from './edtScheduleService';

export function getChefPoleEdtDashboardStats() {
  const weekStart = weekStartIso(new Date());
  const groupes = listDigitalGroupes();
  const summary = getEdtWeekSummary(weekStart, groupes.length);
  const schedules = getSchedulesForWeek(weekStart);

  const filiereChart = DIGITAL_FILIERES.map((f) => {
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
    filiereCount: DIGITAL_FILIERES.length,
    classCount: groupes.length,
  };
}
