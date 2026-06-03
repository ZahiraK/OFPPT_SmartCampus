import type { EdtCsvRow, EdtScheduleRecord, Session, SessionType } from '@/types';
import {
  DIGITAL_POLE_ID,
  getGroupeByCode,
  normalizePersonKey,
  resolveFormateurId,
} from './edtCatalog';
import {
  DEFAULT_EDT_META,
  type EdtBlock,
  type EdtMeta,
  parseEdtCreneau,
  parseEdtDay,
  slotStartHour,
} from './edtTimetable';
import {
  loadStoredEdtSchedules,
  loadStoredEdtSessions,
  saveStoredEdtSchedules,
  saveStoredEdtSessions,
} from './edtStorage';
import { DEMO_MODULE } from './constants';

export { parseEdtDay, parseEdtCreneau };

export interface EdtImportResult {
  schedules: EdtScheduleRecord[];
  sessionsCreated: number;
  groupeCount: number;
  rowCount: number;
  warnings: string[];
}

export interface EdtConflictResult {
  ok: boolean;
  reason?: string;
}

function mondayOfWeek(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  x.setDate(x.getDate() + diff);
  return x;
}

/** Date locale YYYY-MM-DD (évite le décalage UTC de toISOString) */
export function formatLocalDateIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function weekStartIso(d: Date): string {
  return formatLocalDateIso(mondayOfWeek(d));
}

export function parseWeekInput(value: string): string {
  if (!value) return weekStartIso(new Date());
  return weekStartIso(new Date(`${value}T12:00:00`));
}

function blocksOverlap(a: EdtBlock, b: EdtBlock): boolean {
  if (a.day !== b.day) return false;
  return a.startCol <= b.endCol && b.startCol <= a.endCol;
}

function isOnlineSalle(salle: string): boolean {
  const s = salle.toLowerCase();
  return s.includes('distance') || s.includes('ligne') || s.includes('online');
}

/** Vérifie conflits groupe / formateur / salle pour un bloc */
export function validateEdtBlockPlacement(
  schedules: EdtScheduleRecord[],
  block: EdtBlock,
  context: {
    groupeId: string;
    weekStart: string;
    excludeBlockId?: string;
  }
): EdtConflictResult {
  const weekSchedules = schedules.filter((s) => s.weekStart === context.weekStart);

  for (const schedule of weekSchedules) {
    for (const existing of schedule.blocks) {
      if (context.excludeBlockId && existing.id === context.excludeBlockId) continue;
      if (!blocksOverlap(existing, block)) continue;

      if (schedule.groupeId === context.groupeId) {
        return {
          ok: false,
          reason: `Le groupe a déjà une séance ce jour sur ce créneau (${existing.module}).`,
        };
      }

      if (
        block.formateurId &&
        existing.formateurId === block.formateurId &&
        normalizePersonKey(existing.formateur) === normalizePersonKey(block.formateur)
      ) {
        return {
          ok: false,
          reason: `Le formateur est déjà occupé (${existing.module} — ${schedule.meta.groupe}).`,
        };
      }

      if (
        !isOnlineSalle(block.salle) &&
        !isOnlineSalle(existing.salle) &&
        normalizePersonKey(existing.salle) === normalizePersonKey(block.salle)
      ) {
        return {
          ok: false,
          reason: `La salle « ${block.salle} » est déjà réservée (${existing.module}).`,
        };
      }
    }
  }

  return { ok: true };
}

function csvRowToBlock(row: EdtCsvRow, index: number): EdtBlock {
  const { startCol, endCol } = parseEdtCreneau(row.creneau);
  const formateurId = resolveFormateurId(row.formateur);
  return {
    id: `blk-${row.groupeCode}-${row.jour}-${row.creneau}-${index}`,
    day: parseEdtDay(row.jour),
    startCol,
    endCol,
    module: row.module,
    formateur: row.formateur,
    salle: row.salle,
    formateurId,
  };
}

function blockToSession(
  block: EdtBlock,
  row: EdtCsvRow,
  weekStart: string,
  groupeId: string
): Session {
  const monday = new Date(weekStart + 'T00:00:00');
  const date = new Date(monday);
  date.setDate(date.getDate() + block.day);
  const { h, m } = slotStartHour(block.startCol);
  date.setHours(h, m, 0, 0);

  return {
    id: `sess-edt-${block.id}`,
    moduleId: DEMO_MODULE.id,
    moduleName: block.module,
    formateurId: block.formateurId ?? 'form-unknown',
    formateurName: block.formateur,
    groupeId,
    groupeName: row.groupeCode,
    salle: block.salle,
    dateTime: date,
    duration: 2,
    type: (row.type ?? 'présentiel') as SessionType,
    poleId: DIGITAL_POLE_ID,
  };
}

export function importEdtFromCsvRows(
  rows: EdtCsvRow[],
  weekStartDate: Date,
  importedBy: string
): EdtImportResult {
  const weekStart = weekStartIso(weekStartDate);
  const warnings: string[] = [];
  const byGroupe = new Map<string, { rows: EdtCsvRow[]; blocks: EdtBlock[] }>();

  rows.forEach((row, index) => {
    const g = getGroupeByCode(row.groupeCode);
    if (!g) return;
    const block = csvRowToBlock(row, index);
    if (!block.formateurId) {
      warnings.push(`Formateur non reconnu : « ${row.formateur} » (${row.groupeCode}).`);
    }
    const entry = byGroupe.get(g.groupeId) ?? { rows: [], blocks: [] };
    entry.rows.push(row);
    entry.blocks.push(block);
    byGroupe.set(g.groupeId, entry);
  });

  const existing = loadStoredEdtSchedules().filter((s) => s.weekStart !== weekStart);
  const newSchedules: EdtScheduleRecord[] = [];
  const newSessions: Session[] = loadStoredEdtSessions().filter((s) => {
    const d = s.dateTime;
    return weekStartIso(d) !== weekStart;
  });

  for (const [groupeId, { rows: gRows, blocks }] of byGroupe) {
    const groupe = getGroupeByCode(gRows[0].groupeCode)!;
    const schedule: EdtScheduleRecord = {
      id: `edt-${weekStart}-${groupeId}`,
      poleId: DIGITAL_POLE_ID,
      filiereCode: groupe.filiereCode,
      groupeId,
      groupeCode: groupe.code,
      weekStart,
      blocks: [],
      meta: {
        groupe: groupe.code,
        annee: groupe.annee,
        masseHoraire: `${blocks.length * 2}H`,
      },
      importedAt: new Date(),
      importedBy,
      updatedAt: new Date(),
    };

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      const check = validateEdtBlockPlacement([...existing, ...newSchedules], block, {
        groupeId,
        weekStart,
      });
      if (!check.ok) {
        warnings.push(`${groupe.code} — ${check.reason}`);
        continue;
      }
      schedule.blocks.push(block);
      newSessions.push(blockToSession(block, gRows[i], weekStart, groupeId));
    }

    if (schedule.blocks.length > 0) {
      newSchedules.push(schedule);
    }
  }

  saveStoredEdtSchedules([...existing, ...newSchedules]);
  saveStoredEdtSessions(newSessions);

  return {
    schedules: newSchedules,
    sessionsCreated: newSessions.filter((s) => weekStartIso(s.dateTime) === weekStart).length,
    groupeCount: newSchedules.length,
    rowCount: rows.length,
    warnings,
  };
}

export function getSchedulesForWeek(weekStart: string): EdtScheduleRecord[] {
  const ws = parseWeekInput(weekStart);
  return loadStoredEdtSchedules().filter((s) => s.weekStart === ws);
}

/** Supprime tous les emplois et séances importés pour une semaine */
export function clearEdtWeek(weekStart: string): number {
  const ws = parseWeekInput(weekStart);
  const schedules = loadStoredEdtSchedules();
  const removed = schedules.filter((s) => s.weekStart === ws).length;
  saveStoredEdtSchedules(schedules.filter((s) => s.weekStart !== ws));
  saveStoredEdtSessions(
    loadStoredEdtSessions().filter((s) => weekStartIso(s.dateTime) !== ws)
  );
  return removed;
}

export function getScheduleForGroupe(
  groupeId: string,
  weekStart?: string
): EdtScheduleRecord | undefined {
  const ws = weekStart ? parseWeekInput(weekStart) : weekStartIso(new Date());
  return loadStoredEdtSchedules().find((s) => s.groupeId === groupeId && s.weekStart === ws);
}

export function getBlocksForGroupe(
  groupeId: string,
  weekStart?: string
): EdtBlock[] {
  const schedule = getScheduleForGroupe(groupeId, weekStart);
  if (schedule?.blocks.length) return schedule.blocks as EdtBlock[];
  return [];
}

export function getBlocksForFormateur(
  formateurId: string,
  formateurName: string,
  weekStart?: string
): EdtBlock[] {
  const ws = weekStart ?? weekStartIso(new Date());
  const nameKey = normalizePersonKey(formateurName);
  const blocks: EdtBlock[] = [];

  for (const schedule of getSchedulesForWeek(ws)) {
    for (const b of schedule.blocks) {
      if (b.formateurId === formateurId || normalizePersonKey(b.formateur) === nameKey) {
        blocks.push(b as EdtBlock);
      }
    }
  }

  return blocks.length ? blocks : [];
}

export function getEdtMetaForGroupe(groupeId: string, groupeCode: string): EdtMeta {
  const schedule = getScheduleForGroupe(groupeId);
  return {
    ...DEFAULT_EDT_META,
    groupe: schedule?.meta.groupe ?? groupeCode,
    annee: schedule?.meta.annee ?? DEFAULT_EDT_META.annee,
    masseHoraire: schedule?.meta.masseHoraire ?? DEFAULT_EDT_META.masseHoraire,
  };
}

export function updateFormateurEdtBlock(
  scheduleId: string,
  blockId: string,
  patch: Partial<Pick<EdtBlock, 'module' | 'salle' | 'formateur' | 'day' | 'startCol' | 'endCol'>>,
  formateurId: string
): EdtConflictResult {
  const schedules = loadStoredEdtSchedules();
  const schedule = schedules.find((s) => s.id === scheduleId);
  if (!schedule) return { ok: false, reason: 'Emploi du temps introuvable.' };

  const idx = schedule.blocks.findIndex((b) => b.id === blockId);
  if (idx < 0) return { ok: false, reason: 'Séance introuvable.' };

  const current = schedule.blocks[idx] as EdtBlock;
  const owns =
    current.formateurId === formateurId ||
    resolveFormateurId(current.formateur) === formateurId;
  if (!owns) {
    return { ok: false, reason: 'Vous ne pouvez modifier que vos propres séances.' };
  }

  const updated: EdtBlock = { ...current, ...patch, formateurId };
  const check = validateEdtBlockPlacement(schedules, updated, {
    groupeId: schedule.groupeId,
    weekStart: schedule.weekStart,
    excludeBlockId: blockId,
  });
  if (!check.ok) return check;

  schedule.blocks[idx] = updated;
  schedule.updatedAt = new Date();
  saveStoredEdtSchedules(schedules);

  const sessions = loadStoredEdtSessions();
  const sessId = `sess-edt-${blockId}`;
  const si = sessions.findIndex((s) => s.id === sessId);
  if (si >= 0) {
    const monday = new Date(schedule.weekStart + 'T00:00:00');
    const date = new Date(monday);
    date.setDate(date.getDate() + updated.day);
    const { h, m } = slotStartHour(updated.startCol);
    date.setHours(h, m, 0, 0);
    sessions[si] = {
      ...sessions[si],
      moduleName: updated.module,
      salle: updated.salle,
      dateTime: date,
    };
    saveStoredEdtSessions(sessions);
  }

  return { ok: true };
}

export function findScheduleContainingBlock(
  blockId: string,
  weekStart?: string
): EdtScheduleRecord | undefined {
  const ws = weekStart ?? weekStartIso(new Date());
  return loadStoredEdtSchedules().find(
    (s) => s.weekStart === ws && s.blocks.some((b) => b.id === blockId)
  );
}
