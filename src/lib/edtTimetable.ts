/** OFPPT EDT — créneaux fixes CMC */

import type { EstablishmentId } from '@/types';

export const EDT_DAYS = ['LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI'] as const;

const DAY_ALIASES: Record<string, number> = {
  lundi: 0,
  mon: 0,
  mardi: 1,
  mar: 1,
  mercredi: 2,
  mer: 2,
  jeudi: 3,
  jeu: 3,
  vendredi: 4,
  ven: 4,
  samedi: 5,
  sam: 5,
};

/** Colonnes indices pour créneaux S1–S4 (hors pauses) */
export const EDT_SLOT_COLS = { S1: 0, S2: 2, S3: 3, S4: 5 } as const;

export function parseEdtDay(jour: string): number {
  const key = jour.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  if (/^[1-6]$/.test(key)) return Number(key) - 1;
  const idx = DAY_ALIASES[key];
  if (idx === undefined) throw new Error(`Jour invalide : « ${jour} »`);
  return idx;
}

export function parseEdtCreneau(creneau: string): { startCol: number; endCol: number } {
  const raw = creneau.trim().toUpperCase().replace(/\s/g, '');
  const range = raw.match(/^S([1-4])-S([1-4])$/);
  if (range) {
    const a = Number(range[1]) as 1 | 2 | 3 | 4;
    const b = Number(range[2]) as 1 | 2 | 3 | 4;
    const startCol = EDT_SLOT_COLS[`S${a}` as keyof typeof EDT_SLOT_COLS];
    const endCol = EDT_SLOT_COLS[`S${b}` as keyof typeof EDT_SLOT_COLS];
    if (startCol > endCol) throw new Error(`Créneau invalide : ${creneau}`);
    return { startCol, endCol };
  }
  const single = raw.match(/^S([1-4])$/);
  if (!single) throw new Error(`Créneau invalide : « ${creneau} » (S1–S4 ou S1-S2)`);
  const n = Number(single[1]) as 1 | 2 | 3 | 4;
  const col = EDT_SLOT_COLS[`S${n}` as keyof typeof EDT_SLOT_COLS];
  return { startCol: col, endCol: col };
}

export function slotStartHour(col: number): { h: number; m: number } {
  if (col === 0) return { h: 8, m: 30 };
  if (col === 2) return { h: 11, m: 10 };
  if (col === 3) return { h: 13, m: 30 };
  return { h: 16, m: 10 };
}

export const EDT_ROW_LABELS = ['Module', 'Formateur', 'Salle'] as const;

export type EdtRowKind = (typeof EDT_ROW_LABELS)[number];

/** Colonnes de la grille : séance ou pause 20 min */
export const EDT_COLUMNS = [
  { id: 's1', type: 'session' as const, label: '08h30 — 10h50', short: '08h30' },
  { id: 'b1', type: 'break' as const, label: 'Pause 20 min', short: '10h50\n11h10' },
  { id: 's2', type: 'session' as const, label: '11h10 — 13h30', short: '11h10' },
  { id: 's3', type: 'session' as const, label: '13h30 — 15h50', short: '13h30' },
  { id: 'b2', type: 'break' as const, label: 'Pause 20 min', short: '15h50\n16h10' },
  { id: 's4', type: 'session' as const, label: '16h10 — 18h30', short: '16h10' },
] as const;

export const EDT_COL_COUNT = EDT_COLUMNS.length;

/** Durée d'un créneau S1, S2, S3 ou S4 (2 h 30) */
export const EDT_SESSION_HOURS = 2.5;
export const EDT_SESSION_MINUTES = 150;

export const EDT_SLOT_DURATION_LABEL = '2h30';

/** Colonnes grille : S1, S2, S3, S4 */
export const EDT_SLOT_COL_INDEXES = [0, 2, 3, 5] as const;

export interface EdtBlock {
  id: string;
  day: number;
  /** Index colonne début (0–5) */
  startCol: number;
  /** Index colonne fin inclus */
  endCol: number;
  module: string;
  formateur: string;
  salle: string;
  highlight?: boolean;
  formateurId?: string;
  /** Complément saisi par le chef de pôle */
  manual?: boolean;
}

export interface EdtMeta {
  institution: string;
  title: string;
  anneeFormation: string;
  groupe: string;
  masseHoraire: string;
  annee: '1' | '2';
  niveau: string;
  modeFormation: string;
}

export const DEFAULT_EDT_META: EdtMeta = {
  institution: 'OFPPT CMC TTA',
  title: 'EMPLOI DU TEMPS PAR GROUPE COURS DU JOUR',
  anneeFormation: '2025/2026',
  groupe: 'DEVWFS202',
  masseHoraire: '12,5H',
  annee: '2',
  niveau: '',
  modeFormation: 'Cours du jour',
};

const EDT_META_BY_ESTABLISHMENT: Record<EstablishmentId, EdtMeta> = {
  cmc: DEFAULT_EDT_META,
  ofppt: {
    institution: 'OFPPT — Centre de formation',
    title: 'EMPLOI DU TEMPS PAR GROUPE',
    anneeFormation: '2025/2026',
    groupe: 'DEVWFS201',
    masseHoraire: '0H',
    annee: '2',
    niveau: '',
    modeFormation: 'Formation qualifiante',
  },
};

export function getEstablishmentEdtMeta(establishmentId: EstablishmentId = 'cmc'): EdtMeta {
  return { ...EDT_META_BY_ESTABLISHMENT[establishmentId] };
}

/** Données calquées sur le document OFPPT (photo) */
export function getEdtBlocksForWeek(): EdtBlock[] {
  return [
    // MERCREDI — créneau test (aligné formateur JIHAD / démo Karim)
    {
      id: 'mer-s2',
      day: 2,
      startCol: 2,
      endCol: 2,
      module: 'Développer en front-end',
      formateur: 'JIHAD JANJARY',
      salle: 'SM4',
    },
    // MARDI — 2 blocs matin (08h30-10h50 et 11h10-13h30)
    {
      id: 'mar-s1',
      day: 1,
      startCol: 0,
      endCol: 0,
      module: 'Développer en front-end',
      formateur: 'JIHAD JANJARY',
      salle: 'a distance',
    },
    {
      id: 'mar-s2',
      day: 1,
      startCol: 2,
      endCol: 2,
      module: 'Développer en front-end',
      formateur: 'JIHAD JANJARY',
      salle: 'a distance',
    },
    // JEUDI — matin 08h30-13h30 (S1 + pause + S2)
    {
      id: 'jeu-am',
      day: 3,
      startCol: 0,
      endCol: 2,
      module: 'PIE 2 FORMATION QALIFIANTE',
      formateur: 'DRISS ECH-CHOUYAKH',
      salle: 'salle de cours 2',
      highlight: true,
    },
    // JEUDI — après-midi 13h30-18h30 (S3 + pause + S4)
    {
      id: 'jeu-pm',
      day: 3,
      startCol: 3,
      endCol: 5,
      module: 'Développer en front-end',
      formateur: 'JIHAD JANJARY',
      salle: 'SM4',
    },
    // VENDREDI — matin 08h30-10h50
    {
      id: 'ven-s1',
      day: 4,
      startCol: 0,
      endCol: 0,
      module: 'Développer en front-end',
      formateur: 'JIHAD JANJARY',
      salle: 'SM4',
    },
  ];
}

export function formatEdtWeekPeriod(weekStart: Date): string {
  const d = weekStart.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  return `A PARTIR SEMAINE DU ${d}`;
}

export type EdtSegment =
  | { kind: 'break' }
  | { kind: 'empty' }
  | { kind: 'block'; block: EdtBlock; colSpan: number };

function sessionLabelKey(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

function blocksSameSession(a: EdtBlock, b: EdtBlock): boolean {
  return (
    sessionLabelKey(a.module) === sessionLabelKey(b.module) &&
    sessionLabelKey(a.formateur) === sessionLabelKey(b.formateur) &&
    sessionLabelKey(a.salle) === sessionLabelKey(b.salle)
  );
}

/** Blocs avec module renseigné (placeholders import ignorés pour la masse) */
export function activeEdtBlocks(blocks: EdtBlock[]): EdtBlock[] {
  return blocks.filter((b) => sessionLabelKey(b.module).length > 0);
}

/** Nombre de créneaux S1–S4 couverts par un bloc (hors colonnes pause) */
export function countSessionSlotsInBlock(block: EdtBlock): number {
  let n = 0;
  for (let c = block.startCol; c <= block.endCol; c++) {
    if (EDT_COLUMNS[c].type === 'session') n++;
  }
  return n;
}

export function countSessionSlotsInBlocks(blocks: EdtBlock[]): number {
  return blocks.reduce((sum, b) => sum + countSessionSlotsInBlock(b), 0);
}

function sessionColKeys(block: EdtBlock): string[] {
  const keys: string[] = [];
  for (let c = block.startCol; c <= block.endCol; c++) {
    if (EDT_COLUMNS[c].type === 'session') keys.push(`${block.day}-${c}`);
  }
  return keys;
}

/** Créneaux distincts (évite de compter 2× S1 + S2 + S1–S2 le même jour) */
export function countUniqueSessionSlotsInBlocks(blocks: EdtBlock[]): number {
  const slots = new Set<string>();
  for (const block of blocks) {
    for (const key of sessionColKeys(block)) slots.add(key);
  }
  return slots.size;
}

/**
 * Supprime les blocs inclus dans un autre (ex. S1 et S2 en doublon d’un S1–S2).
 */
export function dropRedundantEdtBlocks(blocks: EdtBlock[]): EdtBlock[] {
  return blocks.filter((b, i, arr) => {
    const cols = sessionColKeys(b);
    if (cols.length === 0) return false;
    return !arr.some((other, j) => {
      if (j === i || other.day !== b.day) return false;
      const coversAll = cols.every((key) => {
        const col = Number(key.split('-')[1]);
        return other.startCol <= col && other.endCol >= col;
      });
      return (
        coversAll &&
        countSessionSlotsInBlock(other) >= countSessionSlotsInBlock(b)
      );
    });
  });
}

/** S1 + S2 (ou S3 + S4) même jour / même cours → un bloc S1–S2 (5 h) */
export function normalizeEdtBlocks(blocks: EdtBlock[]): EdtBlock[] {
  const deduped = dropRedundantEdtBlocks(activeEdtBlocks(blocks));
  const byDay = new Map<number, EdtBlock[]>();
  for (const b of deduped) {
    const list = byDay.get(b.day) ?? [];
    list.push(b);
    byDay.set(b.day, list);
  }

  const out: EdtBlock[] = [];
  for (const dayBlocks of byDay.values()) {
    const used = new Set<string>();

    const tryMergePair = (colA: number, colB: number, endCol: number) => {
      const a = dayBlocks.find(
        (b) =>
          !used.has(b.id) &&
          b.startCol === colA &&
          b.endCol === colA &&
          countSessionSlotsInBlock(b) === 1
      );
      const b = dayBlocks.find(
        (x) =>
          !used.has(x.id) &&
          x.startCol === colB &&
          x.endCol === colB &&
          countSessionSlotsInBlock(x) === 1 &&
          a &&
          blocksSameSession(a, x)
      );
      if (!a || !b) return;
      used.add(a.id);
      used.add(b.id);
      out.push({
        ...a,
        id: `merged-${a.id}-${b.id}`,
        startCol: colA,
        endCol,
      });
    };

    tryMergePair(0, 2, 2);
    tryMergePair(3, 5, 5);

    for (const b of dayBlocks) {
      if (!used.has(b.id)) out.push(b);
    }
  }

  return out;
}

function collectDaySessionCols(blocks: EdtBlock[]): Map<number, Set<number>> {
  const dayCols = new Map<number, Set<number>>();
  for (const block of normalizeEdtBlocks(activeEdtBlocks(blocks))) {
    const cols = dayCols.get(block.day) ?? new Set<number>();
    for (let c = block.startCol; c <= block.endCol; c++) {
      if (EDT_COLUMNS[c].type === 'session') cols.add(c);
    }
    dayCols.set(block.day, cols);
  }
  return dayCols;
}

/** Chaque créneau S présent sur la journée = 2 h 30 */
export function masseHoursForDayCols(cols: Set<number>): number {
  return cols.size * EDT_SESSION_HOURS;
}

export function sessionSlotsDurationHours(slotCount: number): number {
  return slotCount * EDT_SESSION_HOURS;
}

/** Affiche 2h30, 5h, 10h… */
export function hoursToDurationLabel(hours: number): string {
  const totalMin = Math.round(hours * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (m === 0) return `${h}h`;
  return `${h}h${String(m).padStart(2, '0')}`;
}

export function computeMasseHoursFromBlocks(blocks: EdtBlock[]): number {
  const dayCols = collectDaySessionCols(blocks);
  let total = 0;
  for (const cols of dayCols.values()) total += masseHoursForDayCols(cols);
  return total;
}

export function formatMasseHoraire(totalHours: number): string {
  const rounded = Math.round(totalHours * 10) / 10;
  const str = Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(1).replace('.', ',');
  return `${str}H`;
}

/** Heures pour un bloc (S1 → 2h30, S1–S2 → 2h30+2h30 = 5h) */
export function blockSessionHours(block: EdtBlock): number {
  return sessionSlotsDurationHours(countSessionSlotsInBlock(block));
}

/** Heures pour un libellé de créneau import / formulaire */
export function creneauSessionHours(creneau: string): number {
  const { startCol, endCol } = parseEdtCreneau(creneau);
  let n = 0;
  for (let c = startCol; c <= endCol; c++) {
    if (EDT_COLUMNS[c].type === 'session') n++;
  }
  return sessionSlotsDurationHours(n);
}

export function formatDurationHours(hours: number): string {
  return hoursToDurationLabel(hours);
}

/** Masse horaire hebdomadaire = nb de créneaux S × 2 h 30 */
export function computeMasseHoraireFromBlocks(blocks: EdtBlock[]): string {
  return formatMasseHoraire(computeMasseHoursFromBlocks(blocks));
}

/** En-tête EDT : masse toujours recalculée depuis les blocs normalisés de la classe */
export function buildEdtMeta(
  blocks: EdtBlock[],
  overrides?: Partial<Pick<EdtMeta, 'groupe' | 'annee' | 'institution' | 'title' | 'anneeFormation' | 'niveau' | 'modeFormation'>>
): EdtMeta {
  const normalized = normalizeEdtBlocks(activeEdtBlocks(blocks));
  return {
    ...DEFAULT_EDT_META,
    ...overrides,
    groupe: overrides?.groupe ?? DEFAULT_EDT_META.groupe,
    annee: (overrides?.annee ?? DEFAULT_EDT_META.annee) as '1' | '2',
    masseHoraire:
      normalized.length > 0
        ? computeMasseHoraireFromBlocks(normalized)
        : '0H',
  };
}

export function getCellValue(block: EdtBlock, row: EdtRowKind): string {
  if (row === 'Module') return block.module;
  if (row === 'Formateur') return block.formateur;
  return block.salle;
}

/** Fin de segment session sans franchir une colonne « pause » */
function sessionSpanEnd(block: EdtBlock, fromCol: number): number {
  let spanEnd = fromCol;
  for (let c = fromCol; c <= block.endCol; c++) {
    if (EDT_COLUMNS[c].type === 'break') continue;
    spanEnd = c;
    if (
      c < block.endCol &&
      c + 1 < EDT_COL_COUNT &&
      EDT_COLUMNS[c + 1].type === 'break'
    ) {
      break;
    }
  }
  return spanEnd;
}

/** Construit les segments d'une ligne (Module / Formateur / Salle) pour un jour */
export function getDayRowSegments(day: number, blocks: EdtBlock[]): EdtSegment[] {
  const dayBlocks = blocks.filter((b) => b.day === day);
  const segments: EdtSegment[] = [];
  let col = 0;

  while (col < EDT_COL_COUNT) {
    const colDef = EDT_COLUMNS[col];

    if (colDef.type === 'break') {
      segments.push({ kind: 'break' });
      col += 1;
      continue;
    }

    const block = dayBlocks.find((b) => b.startCol <= col && b.endCol >= col);
    if (block) {
      const spanEnd = sessionSpanEnd(block, col);
      segments.push({ kind: 'block', block, colSpan: spanEnd - col + 1 });
      col = spanEnd + 1;
    } else {
      segments.push({ kind: 'empty' });
      col += 1;
    }
  }

  return segments;
}

export function getBlockTimeRange(block: EdtBlock): string {
  const start = EDT_COLUMNS[block.startCol].label;
  const end = EDT_COLUMNS[block.endCol].label;
  const duration = formatDurationHours(blockSessionHours(block));
  if (block.startCol === block.endCol) {
    return `${start} · ${duration}`;
  }
  const startTime = start.split(' — ')[0] ?? start;
  const endTime = end.split(' — ')[1] ?? end;
  return `${startTime} — ${endTime} · ${duration}`;
}
