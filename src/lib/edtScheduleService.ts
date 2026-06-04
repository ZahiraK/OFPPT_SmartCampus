import type {
  EdtCsvRow,
  EdtScheduleRecord,
  EdtScheduleStatus,
  Session,
  SessionType,
} from '@/types';
import {
  getEdtGroupeByCode,
  getEdtGroupeById,
  getEdtPoleId,
  normalizePersonKey,
  resolveEdtFormateurId,
} from './edtCatalogScope';
import {
  EDT_IMPORT_HEADERS,
  EDT_TEMPLATE_EXAMPLE_ROWS,
  parseEdtMatrix,
} from './edtImportParse';
import {
  buildEdtMeta,
  computeMasseHoursFromBlocks,
  computeMasseHoraireFromBlocks,
  normalizeEdtBlocks,
  EDT_SESSION_HOURS,
  type EdtBlock,
  type EdtMeta,
  EDT_COLUMNS,
  parseEdtCreneau,
  parseEdtDay,
  slotStartHour,
} from './edtTimetable';
import { getDemoGroupeId, DEMO_MODULE } from './constants';
import { resolveEdtEstablishmentId } from './edtEstablishment';
import {
  loadStoredEdtSchedules,
  loadStoredEdtSessions,
  saveStoredEdtSchedules,
  saveStoredEdtSessions,
} from './edtStorage';
import { getAssignmentsForFormateur } from './chefPoleAssignments';
import { notifyEdtPublished } from './notificationStore';
import { formatEdtWeekPeriod } from './edtTimetable';

export { parseEdtDay, parseEdtCreneau };

export function getEdtScheduleStatus(schedule: EdtScheduleRecord): EdtScheduleStatus {
  return schedule.status ?? 'published';
}

export function isEdtSchedulePublished(schedule: EdtScheduleRecord): boolean {
  return getEdtScheduleStatus(schedule) === 'published';
}

export interface EdtImportResult {
  schedules: EdtScheduleRecord[];
  sessionsCreated: number;
  groupeCount: number;
  rowCount: number;
  warnings: string[];
  unknownGroupeCodes: string[];
  skippedRowCount: number;
}

export interface EdtImportOptions {
  /** false = remplace toute la semaine ; true = met à jour uniquement les classes du fichier */
  merge?: boolean;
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

/** Blocs normalisés + masse recalculée (2h30 par créneau S) */
export function normalizeScheduleRecord(schedule: EdtScheduleRecord): EdtScheduleRecord {
  const blocks = normalizeEdtBlocks(schedule.blocks as EdtBlock[]);
  const masseHoraire = computeMasseHoraireFromBlocks(blocks);
  return {
    ...schedule,
    blocks,
    meta: { ...schedule.meta, masseHoraire },
  };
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
  const formateurId = resolveEdtFormateurId(row.formateurEmail ?? row.formateur);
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

/** Une séance dashboard par créneau S1–S4 (2 h 30 chacun) */
function blockToSessions(
  block: EdtBlock,
  weekStart: string,
  groupeId: string,
  groupeCode: string,
  sessionType: SessionType = 'présentiel'
): Session[] {
  const monday = new Date(weekStart + 'T00:00:00');
  const sessions: Session[] = [];

  for (let col = block.startCol; col <= block.endCol; col++) {
    if (EDT_COLUMNS[col].type !== 'session') continue;
    const date = new Date(monday);
    date.setDate(date.getDate() + block.day);
    const { h, m } = slotStartHour(col);
    date.setHours(h, m, 0, 0);

    sessions.push({
      id: `sess-edt-${block.id}-c${col}`,
      moduleId: DEMO_MODULE.id,
      moduleName: block.module,
      formateurId: block.formateurId ?? 'form-unknown',
      formateurName: block.formateur,
      groupeId,
      groupeName: groupeCode,
      salle: block.salle,
      dateTime: date,
      duration: EDT_SESSION_HOURS,
      type: sessionType,
      poleId: getEdtPoleId(),
    });
  }

  return sessions;
}

/** Séances dashboard : uniquement les EDT publiés pour la semaine */
function rebuildPublishedSessionsForWeek(weekStart: string): void {
  const ws = parseWeekInput(weekStart);
  const published = loadStoredEdtSchedules().filter(
    (s) => s.weekStart === ws && isEdtSchedulePublished(s)
  );
  const kept = loadStoredEdtSessions().filter((s) => weekStartIso(s.dateTime) !== ws);
  const sessions: Session[] = [];
  const seenSlot = new Set<string>();
  for (const schedule of published) {
    const blocks = normalizeEdtBlocks(schedule.blocks as EdtBlock[]);
    for (const block of blocks) {
      for (const sess of blockToSessions(
        block,
        schedule.weekStart,
        schedule.groupeId,
        schedule.groupeCode
      )) {
        const slotKey = `${sess.groupeId}-${new Date(sess.dateTime).toISOString()}`;
        if (seenSlot.has(slotKey)) continue;
        seenSlot.add(slotKey);
        sessions.push(sess);
      }
    }
  }
  saveStoredEdtSessions([...kept, ...sessions]);
}

export function importEdtFromCsvRows(
  rows: EdtCsvRow[],
  weekStartDate: Date,
  importedBy: string,
  options?: EdtImportOptions
): EdtImportResult {
  const weekStart = weekStartIso(weekStartDate);
  const merge = options?.merge ?? true;
  const warnings: string[] = [];
  const unknownCodes = new Set<string>();
  const byGroupe = new Map<string, { rows: EdtCsvRow[]; blocks: EdtBlock[] }>();
  let skippedRowCount = 0;

  rows.forEach((row, index) => {
    const g = getEdtGroupeByCode(row.groupeCode);
    if (!g) {
      skippedRowCount += 1;
      unknownCodes.add(row.groupeCode.trim().toUpperCase() || '(vide)');
      return;
    }
    const block = csvRowToBlock(row, index);
    if (!block.formateurId) {
      warnings.push(
        `Formateur non reconnu : « ${row.formateur} » (${row.groupeCode}) — renseignez formateur_email.`
      );
    }
    const entry = byGroupe.get(g.groupeId) ?? { rows: [], blocks: [] };
    entry.rows.push(row);
    entry.blocks.push(block);
    byGroupe.set(g.groupeId, entry);
  });

  const importedGroupeIds = new Set<string>();
  const allForWeek = loadStoredEdtSchedules().filter((s) => s.weekStart === weekStart);
  const existing = merge
    ? loadStoredEdtSchedules().filter((s) => s.weekStart !== weekStart)
    : loadStoredEdtSchedules().filter((s) => s.weekStart !== weekStart);
  const newSchedules: EdtScheduleRecord[] = [];

  for (const [groupeId, { rows: gRows, blocks }] of byGroupe) {
    const groupe = getEdtGroupeByCode(gRows[0].groupeCode)!;
    const schedule: EdtScheduleRecord = {
      id: `edt-${weekStart}-${groupeId}`,
      poleId: getEdtPoleId(),
      filiereCode: groupe.filiereCode,
      groupeId,
      groupeCode: groupe.code,
      weekStart,
      blocks: [],
      status: 'draft',
      meta: {
        groupe: groupe.code,
        annee: groupe.annee,
        masseHoraire: '0H',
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
    }

    if (schedule.blocks.length > 0) {
      schedule.blocks = normalizeEdtBlocks(schedule.blocks as EdtBlock[]);
      schedule.meta.masseHoraire = computeMasseHoraireFromBlocks(
        schedule.blocks as EdtBlock[]
      );
      newSchedules.push(schedule);
      importedGroupeIds.add(groupeId);
    }
  }

  let merged: EdtScheduleRecord[];
  if (merge) {
    const kept = allForWeek.filter((s) => !importedGroupeIds.has(s.groupeId));
    merged = [...existing, ...kept, ...newSchedules];
  } else {
    merged = [...existing, ...newSchedules];
  }

  saveStoredEdtSchedules(merged);
  rebuildPublishedSessionsForWeek(weekStart);

  if (unknownCodes.size > 0) {
    warnings.unshift(
      `Code(s) groupe inconnu(s) : ${[...unknownCodes].join(', ')} — ajoutez la classe ou corrigez l'onglet Excel.`
    );
  }

  const sessionsCreated = newSchedules.reduce((n, s) => n + s.blocks.length, 0);

  return {
    schedules: newSchedules,
    sessionsCreated,
    groupeCount: newSchedules.length,
    rowCount: rows.length,
    warnings,
    unknownGroupeCodes: [...unknownCodes],
    skippedRowCount,
  };
}

export interface EdtPublishFilter {
  filiereCode?: string;
  groupeId?: string;
  /** true = pas de notification (ex. seed démo automatique) */
  silent?: boolean;
}

/** Publie les EDT en brouillon : visible stagiaires / formateurs + séances dashboard */
export function publishEdtForWeek(
  weekStart: string,
  publishedBy: string,
  filter?: EdtPublishFilter
): number {
  const ws = parseWeekInput(weekStart);
  const schedules = loadStoredEdtSchedules();
  let count = 0;
  const publishedCodes: string[] = [];
  const now = new Date();

  for (const schedule of schedules) {
    if (schedule.weekStart !== ws) continue;
    if (getEdtScheduleStatus(schedule) === 'published') continue;
    if (filter?.filiereCode && schedule.filiereCode !== filter.filiereCode) continue;
    if (filter?.groupeId && schedule.groupeId !== filter.groupeId) continue;
    if (schedule.blocks.length === 0) continue;

    schedule.status = 'published';
    schedule.publishedAt = now;
    schedule.publishedBy = publishedBy;
    schedule.updatedAt = now;
    count++;
    publishedCodes.push(schedule.groupeCode);
  }

  if (count > 0) {
    saveStoredEdtSchedules(schedules);
    rebuildPublishedSessionsForWeek(ws);
    if (!filter?.silent) {
      notifyEdtPublished(formatEdtWeekPeriod(new Date(`${ws}T12:00:00`)), publishedCodes);
    }
  }

  return count;
}

/** Repasse un EDT publié en brouillon (masqué stagiaires / formateurs) */
export function unpublishEdtForWeek(
  weekStart: string,
  _unpublishedBy: string,
  filter?: EdtPublishFilter
): number {
  const ws = parseWeekInput(weekStart);
  const schedules = loadStoredEdtSchedules();
  let count = 0;
  const now = new Date();

  for (const schedule of schedules) {
    if (schedule.weekStart !== ws) continue;
    if (!isEdtSchedulePublished(schedule)) continue;
    if (filter?.filiereCode && schedule.filiereCode !== filter.filiereCode) continue;
    if (filter?.groupeId && schedule.groupeId !== filter.groupeId) continue;

    schedule.status = 'draft';
    schedule.publishedAt = undefined;
    schedule.publishedBy = undefined;
    schedule.updatedAt = now;
    count++;
  }

  if (count > 0) {
    saveStoredEdtSchedules(schedules);
    rebuildPublishedSessionsForWeek(ws);
  }

  return count;
}

/** Supprime l'EDT d'une classe pour une semaine */
export function clearEdtForGroupe(weekStart: string, groupeId: string): boolean {
  const ws = parseWeekInput(weekStart);
  const schedules = loadStoredEdtSchedules();
  const before = schedules.length;
  const next = schedules.filter((s) => !(s.weekStart === ws && s.groupeId === groupeId));
  if (next.length === before) return false;
  saveStoredEdtSchedules(next);
  rebuildPublishedSessionsForWeek(ws);
  return true;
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

/** Normalise blocs (S1+S2 → S1–S2) et recalcule la masse horaire en localStorage */
export function refreshStoredEdtSchedules(): void {
  repairAllStaleDevwfs202InStorage();
  const schedules = loadStoredEdtSchedules();
  let changed = false;
  const next = schedules.map((s) => {
    const normalized = normalizeScheduleRecord(s);
    const sameBlocks = JSON.stringify(normalized.blocks) === JSON.stringify(s.blocks);
    const sameMasse = normalized.meta.masseHoraire === (s.meta.masseHoraire ?? '');
    if (sameBlocks && sameMasse) return s;
    changed = true;
    return { ...normalized, updatedAt: new Date() };
  });
  if (!changed) return;
  saveStoredEdtSchedules(next);
  const weeks = new Set(next.map((s) => s.weekStart));
  for (const ws of weeks) {
    rebuildPublishedSessionsForWeek(ws);
  }
  window.dispatchEvent(new Event('cmc-edt-updated'));
}

/** Lignes modèle CSV pour DEVWFS202 uniquement (1× MARDI S1–S2 = 5 h) */
export function devwfs202TemplateCsvRows(): EdtCsvRow[] {
  const map = Object.fromEntries(EDT_IMPORT_HEADERS.map((key, i) => [key, i]));
  const matrix: unknown[][] = [
    [...EDT_IMPORT_HEADERS],
    ...EDT_TEMPLATE_EXAMPLE_ROWS.filter((row) => row[1] === 'DEVWFS202'),
  ];
  return parseEdtMatrix(matrix, { headerRow: 0, map }).rows;
}

/** Ancien seed démo (MARDI S1 + S2 + JEUDI…) affichait 10H au lieu de 5H */
export function isStaleDevwfs202Edt(blocks: EdtBlock[]): boolean {
  const active = blocks.filter((b) => b.module?.trim());
  const normalized = normalizeEdtBlocks(active);
  const hours = computeMasseHoursFromBlocks(normalized);
  if (hours < 9.5) return false;
  if (new Set(normalized.map((b) => b.day)).size >= 2) return true;
  if (active.length >= 3) return true;
  return normalized.some((b) => b.module.toLowerCase().includes('pie'));
}

/** Réaligne DEVWFS202 sur le modèle courant si l’ancien EDT démo est encore en cache */
export function repairDevwfs202EdtIfStale(weekStart: string): boolean {
  const ws = parseWeekInput(weekStart);
  const hit = loadStoredEdtSchedules().find(
    (s) => s.groupeId === getDemoGroupeId(resolveEdtEstablishmentId()) && s.weekStart === ws
  );
  if (!hit || !isStaleDevwfs202Edt(hit.blocks as EdtBlock[])) return false;
  const rows = devwfs202TemplateCsvRows();
  if (rows.length === 0) return false;
  importEdtFromCsvRows(rows, new Date(`${ws}T12:00:00`), 'demo-repair', {
    merge: true,
  });
  publishEdtForWeek(ws, 'demo-repair', {
    silent: true,
    groupeId: getDemoGroupeId(resolveEdtEstablishmentId()),
  });
  return true;
}

/** Répare le seed DEVWFS202 pour chaque semaine encore en cache (pas seule la semaine courante) */
export function repairAllStaleDevwfs202InStorage(): boolean {
  const weeks = [
    ...new Set(
      loadStoredEdtSchedules()
        .filter((s) => s.groupeId === getDemoGroupeId(resolveEdtEstablishmentId()))
        .map((s) => s.weekStart)
    ),
  ];
  let any = false;
  for (const ws of weeks) {
    if (repairDevwfs202EdtIfStale(ws)) any = true;
  }
  return any;
}

export function getScheduleForGroupe(
  groupeId: string,
  weekStart?: string,
  opts?: { includeDrafts?: boolean }
): EdtScheduleRecord | undefined {
  const ws = weekStart ? parseWeekInput(weekStart) : weekStartIso(new Date());
  const hit = loadStoredEdtSchedules().find((s) => s.groupeId === groupeId && s.weekStart === ws);
  if (!hit) return undefined;
  if (!opts?.includeDrafts && !isEdtSchedulePublished(hit)) return undefined;
  return normalizeScheduleRecord(hit);
}

export function getSchedulesForWeek(weekStart: string): EdtScheduleRecord[] {
  const ws = parseWeekInput(weekStart);
  return loadStoredEdtSchedules()
    .filter((s) => s.weekStart === ws)
    .map(normalizeScheduleRecord);
}

export function getBlocksForGroupe(
  groupeId: string,
  weekStart?: string
): EdtBlock[] {
  const schedule = getScheduleForGroupe(groupeId, weekStart);
  return (schedule?.blocks ?? []) as EdtBlock[];
}

function formateurMatchesBlock(
  block: EdtBlock,
  formateurId: string,
  nameKey: string
): boolean {
  if (block.formateurId === formateurId) return true;
  const fk = normalizePersonKey(block.formateur);
  return fk === nameKey || fk.includes(nameKey) || nameKey.includes(fk);
}

export interface FormateurEdtClassView {
  groupeId: string;
  groupeCode: string;
  blocks: EdtBlock[];
  meta: EdtMeta;
}

/** Une grille par classe (comme stagiaire), uniquement les séances du formateur */
export function getFormateurEdtClassViews(
  formateurId: string,
  formateurName: string,
  weekStart?: string
): FormateurEdtClassView[] {
  const ws = weekStart ?? weekStartIso(new Date());
  const nameKey = normalizePersonKey(formateurName);
  const assignedIds = getAssignmentsForFormateur(formateurId).map((a) => a.groupeId);
  const restrictToAssigned = assignedIds.length > 0;

  const views: FormateurEdtClassView[] = [];
  const seen = new Set<string>();

  for (const schedule of getSchedulesForWeek(ws)) {
    if (!isEdtSchedulePublished(schedule)) continue;
    if (restrictToAssigned && !assignedIds.includes(schedule.groupeId)) continue;

    const classBlocks = normalizeEdtBlocks(schedule.blocks as EdtBlock[]);
    const blocks = classBlocks.filter((b) =>
      formateurMatchesBlock(b, formateurId, nameKey)
    );
    if (blocks.length === 0 || seen.has(schedule.groupeId)) continue;
    seen.add(schedule.groupeId);

    views.push({
      groupeId: schedule.groupeId,
      groupeCode: schedule.groupeCode,
      blocks,
      meta: buildEdtMeta(classBlocks, {
        groupe: schedule.meta.groupe ?? schedule.groupeCode,
        annee: schedule.meta.annee,
      }),
    });
  }

  return views.sort((a, b) => a.groupeCode.localeCompare(b.groupeCode));
}

/** @deprecated Préférer getFormateurEdtClassViews */
export function getBlocksForFormateur(
  formateurId: string,
  formateurName: string,
  weekStart?: string
): EdtBlock[] {
  return getFormateurEdtClassViews(formateurId, formateurName, weekStart).flatMap((v) => v.blocks);
}

export function getEdtMetaForGroupe(
  groupeId: string,
  groupeCode: string,
  weekStart?: string,
  opts?: { includeDrafts?: boolean }
): EdtMeta {
  const schedule = getScheduleForGroupe(groupeId, weekStart, opts);
  if (!schedule) {
    return buildEdtMeta([], { groupe: groupeCode });
  }
  return buildEdtMeta(schedule.blocks as EdtBlock[], {
    groupe: schedule.meta.groupe ?? groupeCode,
    annee: schedule.meta.annee,
  });
}

function applyEdtBlockPatch(
  schedules: EdtScheduleRecord[],
  scheduleId: string,
  blockId: string,
  patch: Partial<Pick<EdtBlock, 'module' | 'salle' | 'formateur' | 'day' | 'startCol' | 'endCol'>>,
  opts?: { formateurId?: string }
): EdtConflictResult {
  const schedule = schedules.find((s) => s.id === scheduleId);
  if (!schedule) return { ok: false, reason: 'Emploi du temps introuvable.' };

  const idx = schedule.blocks.findIndex((b) => b.id === blockId);
  if (idx < 0) return { ok: false, reason: 'Séance introuvable.' };

  const current = schedule.blocks[idx] as EdtBlock;
  const formateurId =
    opts?.formateurId ??
    (patch.formateur
      ? resolveEdtFormateurId(patch.formateur) ?? current.formateurId
      : current.formateurId);

  const updated: EdtBlock = {
    ...current,
    ...patch,
    formateurId,
    formateur: patch.formateur ?? current.formateur,
  };
  const check = validateEdtBlockPlacement(schedules, updated, {
    groupeId: schedule.groupeId,
    weekStart: schedule.weekStart,
    excludeBlockId: blockId,
  });
  if (!check.ok) return check;

  schedule.blocks[idx] = updated;
  schedule.updatedAt = new Date();
  return { ok: true };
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

  const current = schedule.blocks.find((b) => b.id === blockId) as EdtBlock | undefined;
  if (!current) return { ok: false, reason: 'Séance introuvable.' };

  const owns =
    current.formateurId === formateurId ||
    resolveEdtFormateurId(current.formateur) === formateurId;
  if (!owns) {
    return { ok: false, reason: 'Vous ne pouvez modifier que vos propres séances.' };
  }

  const result = applyEdtBlockPatch(schedules, scheduleId, blockId, patch, { formateurId });
  if (!result.ok) return result;

  saveStoredEdtSchedules(schedules);
  const updated = schedules.find((s) => s.id === scheduleId)!;
  if (isEdtSchedulePublished(updated)) {
    rebuildPublishedSessionsForWeek(updated.weekStart);
  }
  return { ok: true };
}

export interface ChefEdtBlockInput {
  module: string;
  formateur: string;
  salle: string;
  day: number;
  startCol: number;
  endCol: number;
  manual?: boolean;
}

/** Crée un EDT brouillon vide pour permettre des ajouts manuels sans import */
export function getOrCreateDraftScheduleForGroupe(
  weekStart: string,
  groupeId: string,
  createdBy: string
): { ok: true; schedule: EdtScheduleRecord } | { ok: false; reason: string } {
  const ws = parseWeekInput(weekStart);
  const schedules = loadStoredEdtSchedules();
  const hit = schedules.find((s) => s.groupeId === groupeId && s.weekStart === ws);
  if (hit) return { ok: true, schedule: hit };

  const groupe = getEdtGroupeById(groupeId);
  if (!groupe) return { ok: false, reason: 'Classe introuvable.' };

  const now = new Date();
  const schedule: EdtScheduleRecord = {
    id: `edt-${ws}-${groupeId}`,
    poleId: getEdtPoleId(),
    filiereCode: groupe.filiereCode,
    groupeId,
    groupeCode: groupe.code,
    weekStart: ws,
    blocks: [],
    status: 'draft',
    meta: {
      groupe: groupe.code,
      annee: groupe.annee,
      masseHoraire: '0H',
    },
    importedAt: now,
    importedBy: createdBy,
    updatedAt: now,
  };

  saveStoredEdtSchedules([...schedules, schedule]);
  return { ok: true, schedule };
}

function persistScheduleAfterChefEdit(scheduleId: string, schedules: EdtScheduleRecord[]): void {
  const idx = schedules.findIndex((s) => s.id === scheduleId);
  if (idx < 0) return;
  schedules[idx] = { ...normalizeScheduleRecord(schedules[idx]), updatedAt: new Date() };
  saveStoredEdtSchedules(schedules);
  const updated = schedules[idx];
  if (isEdtSchedulePublished(updated)) {
    rebuildPublishedSessionsForWeek(updated.weekStart);
  }
}

/** Modification d'une séance par le chef de pôle (brouillon ou publié) */
export function updateChefEdtBlock(
  scheduleId: string,
  blockId: string,
  patch: Partial<Pick<EdtBlock, 'module' | 'salle' | 'formateur' | 'day' | 'startCol' | 'endCol' | 'manual'>>
): EdtConflictResult {
  const schedules = loadStoredEdtSchedules();
  const result = applyEdtBlockPatch(schedules, scheduleId, blockId, patch);
  if (!result.ok) return result;

  const schedule = schedules.find((s) => s.id === scheduleId)!;
  const idx = schedule.blocks.findIndex((b) => b.id === blockId);
  if (idx >= 0) {
    const b = schedule.blocks[idx] as EdtBlock;
    schedule.blocks[idx] = { ...b, manual: patch.manual ?? b.manual ?? true };
  }
  if (isEdtSchedulePublished(schedule)) {
    schedule.status = 'draft';
    schedule.publishedAt = undefined;
    schedule.publishedBy = undefined;
  }

  persistScheduleAfterChefEdit(scheduleId, schedules);
  return { ok: true };
}

/** Ajoute une séance manuellement (complément après import Excel) */
export function addChefEdtBlock(
  scheduleId: string,
  input: ChefEdtBlockInput
): EdtConflictResult {
  const schedules = loadStoredEdtSchedules();
  const schedule = schedules.find((s) => s.id === scheduleId);
  if (!schedule) return { ok: false, reason: 'Emploi du temps introuvable.' };

  const module = input.module.trim();
  const formateur = input.formateur.trim();
  const salle = input.salle.trim();
  if (!module || !formateur || !salle) {
    return { ok: false, reason: 'Module, formateur et salle sont obligatoires.' };
  }

  const block: EdtBlock = {
    id: `blk-manual-${schedule.groupeId}-${input.day}-${input.startCol}-${Date.now()}`,
    day: input.day,
    startCol: input.startCol,
    endCol: input.endCol,
    module,
    formateur,
    salle,
    formateurId: resolveEdtFormateurId(formateur),
    manual: input.manual ?? true,
  };

  const check = validateEdtBlockPlacement(schedules, block, {
    groupeId: schedule.groupeId,
    weekStart: schedule.weekStart,
  });
  if (!check.ok) return check;

  schedule.blocks.push(block);
  if (getEdtScheduleStatus(schedule) === 'published') {
    schedule.status = 'draft';
    schedule.publishedAt = undefined;
    schedule.publishedBy = undefined;
  }

  persistScheduleAfterChefEdit(scheduleId, schedules);
  return { ok: true };
}

/** Supprime une séance (import ou ajout manuel) */
export function deleteChefEdtBlock(scheduleId: string, blockId: string): EdtConflictResult {
  const schedules = loadStoredEdtSchedules();
  const schedule = schedules.find((s) => s.id === scheduleId);
  if (!schedule) return { ok: false, reason: 'Emploi du temps introuvable.' };

  const before = schedule.blocks.length;
  schedule.blocks = schedule.blocks.filter((b) => b.id !== blockId);
  if (schedule.blocks.length === before) {
    return { ok: false, reason: 'Séance introuvable.' };
  }

  if (getEdtScheduleStatus(schedule) === 'published') {
    schedule.status = 'draft';
    schedule.publishedAt = undefined;
    schedule.publishedBy = undefined;
  }

  persistScheduleAfterChefEdit(scheduleId, schedules);
  return { ok: true };
}

export function getEdtWeekSummary(weekStart: string, totalGroupes: number) {
  const ws = parseWeekInput(weekStart);
  const schedules = getSchedulesForWeek(ws);
  const withEdt = schedules.filter((s) => s.blocks.length > 0);
  const published = withEdt.filter(isEdtSchedulePublished);
  const draft = withEdt.filter((s) => !isEdtSchedulePublished(s));
  const missing = totalGroupes - withEdt.length;
  const complete = published.length === totalGroupes && totalGroupes > 0;

  return {
    totalGroupes,
    withEdtCount: withEdt.length,
    publishedCount: published.length,
    draftCount: draft.length,
    missingCount: Math.max(0, missing),
    isWeekComplete: complete,
  };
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
