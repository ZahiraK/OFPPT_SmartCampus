import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Printer, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { getWeekRange } from '@/lib/utils';
import { exportEdtToExcel } from '@/lib/edtExport';
import {
  buildEdtMeta,
  EDT_COLUMNS,
  EDT_DAYS,
  EDT_ROW_LABELS,
  formatEdtWeekPeriod,
  getBlockTimeRange,
  getCellValue,
  getDayRowSegments,
  type EdtBlock,
  type EdtMeta,
  type EdtRowKind,
} from '@/lib/edtTimetable';
import { edtHighlightClass } from '@/lib/edtTheme';
import { weekStartIso } from '@/lib/edtScheduleService';
import { cn } from '@/lib/utils';

const cellBorder = 'border border-neutral-200';
/** Colonne jour : assez large pour MERCREDI / VENDREDI sans chevauchement */
const dayColClass = 'w-[5.25rem] min-w-[5.25rem] max-w-[5.25rem]';
const dayCell =
  'border border-neutral-200 bg-primary-100 text-primary-800 whitespace-nowrap overflow-hidden';
const kindColClass = 'w-[4.75rem] min-w-[4.75rem] max-w-[4.75rem]';
const kindCell = 'border border-neutral-200 bg-neutral-100 text-neutral-700 whitespace-nowrap';
const breakCell = 'border border-neutral-200 bg-neutral-200';
const sessionCell = 'border border-neutral-200 bg-white text-neutral-800';
const sessionFilled = 'border border-primary-200 bg-primary-50 text-neutral-800';

function TimeHeaderRow() {
  return (
    <tr>
      <th className={cn(cellBorder, 'bg-primary-100', dayColClass)} />
      <th className={cn(cellBorder, 'bg-primary-100', kindColClass)} />
      {EDT_COLUMNS.map((col) => (
        <th
          key={col.id}
          className={cn(
            cellBorder,
            'p-2 text-[11px] font-bold whitespace-pre-line leading-tight',
            col.type === 'break'
              ? 'bg-neutral-200 w-10 min-w-[40px] text-[9px] text-neutral-500'
              : 'bg-primary-400 text-white min-w-[100px]'
          )}
        >
          {col.type === 'break' ? (
            <span className="block" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
              PAUSE
              <br />
              20 min
            </span>
          ) : (
            col.label
          )}
        </th>
      ))}
    </tr>
  );
}

function EdtDataRow({
  dayIndex,
  dayLabel,
  rowKind,
  isFirstRowOfDay,
  blocks,
  editableBlockIds,
  manualBlockIds,
  onEditBlock,
  showEditChrome = true,
}: {
  dayIndex: number;
  dayLabel: string;
  rowKind: EdtRowKind;
  isFirstRowOfDay: boolean;
  blocks: EdtBlock[];
  editableBlockIds?: Set<string>;
  manualBlockIds?: Set<string>;
  onEditBlock?: (block: EdtBlock) => void;
  /** false = même rendu que stagiaire, clic édition sans surbrillance */
  showEditChrome?: boolean;
}) {
  const segments = getDayRowSegments(dayIndex, blocks);

  return (
    <tr>
      {isFirstRowOfDay && (
        <th
          rowSpan={3}
          className={cn(dayCell, dayColClass, 'px-1 py-2 text-[10px] font-bold align-middle text-center')}
        >
          <span className="block leading-tight">{dayLabel}</span>
        </th>
      )}
      <th className={cn(kindCell, kindColClass, 'p-1 text-[10px] font-bold')}>
        {rowKind}
      </th>
      {segments.map((seg, i) => {
        if (seg.kind === 'break') {
          return (
            <td key={i} className={cn(breakCell, 'w-10')} />
          );
        }
        if (seg.kind === 'empty') {
          return <td key={i} className={cn(sessionCell)} />;
        }
        const { block, colSpan } = seg;
        const isManual = manualBlockIds?.has(block.id) || block.manual;
        const canEdit = editableBlockIds?.has(block.id) && rowKind === 'Module' && onEditBlock;
        const editChrome = showEditChrome && canEdit;
        return (
          <td
            key={i}
            colSpan={colSpan}
            className={cn(
              block.module ? sessionFilled : sessionCell,
              showEditChrome && isManual && rowKind === 'Module' && 'ring-2 ring-amber-300/80 bg-amber-50/90',
              'p-2 text-[11px] text-center align-middle relative group',
              block.highlight && edtHighlightClass,
              editChrome && 'cursor-pointer hover:ring-2 hover:ring-primary-400/50',
              canEdit && !showEditChrome && 'cursor-pointer'
            )}
            onClick={canEdit ? () => onEditBlock(block) : undefined}
            title={editChrome ? (isManual ? 'Séance manuelle — modifier' : 'Modifier la séance') : undefined}
          >
            {getCellValue(block, rowKind)}
            {editChrome && (
              <span className="absolute top-1 right-1 text-[9px] text-primary opacity-0 group-hover:opacity-100 print:hidden">
                {isManual ? 'Manuel' : 'Modifier'}
              </span>
            )}
          </td>
        );
      })}
    </tr>
  );
}

export interface EdtWeekViewProps {
  blocks: EdtBlock[];
  meta: EdtMeta;
  /** Blocs de la classe entière pour la masse horaire (ex. formateur : grille filtrée, masse = classe) */
  masseBlocks?: EdtBlock[];
  title?: string;
  showWeekNav?: boolean;
  showExport?: boolean;
  editableBlockIds?: Set<string>;
  manualBlockIds?: Set<string>;
  onEditBlock?: (block: EdtBlock) => void;
  /** false = rendu identique au stagiaire (grille sans chrome d’édition) */
  showEditChrome?: boolean;
  /** Lundi de la semaine affichée (YYYY-MM-DD) — ex. gestion chef de pôle */
  weekStartDate?: string;
  /** Semaine affichée (YYYY-MM-DD lundi) — synchronise les données côté page */
  onWeekChange?: (weekStart: string) => void;
  emptyMessage?: string;
}

export function EdtWeekView({
  blocks,
  meta,
  masseBlocks,
  title,
  showWeekNav = true,
  showExport = true,
  editableBlockIds,
  manualBlockIds,
  onEditBlock,
  showEditChrome = true,
  weekStartDate,
  onWeekChange,
  emptyMessage,
}: EdtWeekViewProps) {
  const [weekBase, setWeekBase] = useState(() =>
    weekStartDate ? new Date(`${weekStartDate}T12:00:00`) : new Date()
  );

  useEffect(() => {
    if (weekStartDate) {
      setWeekBase(new Date(`${weekStartDate}T12:00:00`));
    }
  }, [weekStartDate]);

  const shiftWeek = (deltaDays: number) => {
    const next = new Date(weekBase.getTime() + deltaDays * 86400000);
    setWeekBase(next);
    onWeekChange?.(weekStartIso(next));
  };

  const { start, label } = getWeekRange(weekBase);
  const periodLabel = formatEdtWeekPeriod(start);
  const hasBlocks = blocks.length > 0;

  const displayMeta = useMemo(() => {
    const source = masseBlocks ?? blocks;
    if (source.length === 0) return meta;
    return buildEdtMeta(source, {
      groupe: meta.groupe,
      annee: meta.annee,
      institution: meta.institution,
      title: meta.title,
      anneeFormation: meta.anneeFormation,
      niveau: meta.niveau,
      modeFormation: meta.modeFormation,
    });
  }, [masseBlocks, blocks, meta]);

  const handleExport = () => {
    try {
      exportEdtToExcel(blocks, displayMeta, periodLabel);
      toast.success('Fichier Excel téléchargé');
    } catch {
      toast.error("Erreur lors de l'export Excel");
    }
  };

  const weekToolbar = (title || showWeekNav || showExport) && (
    <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
      {title && <h2 className="text-lg font-bold text-neutral-800">{title}</h2>}
      <div className="flex flex-wrap items-center gap-2 ml-auto">
        {showWeekNav && (
          <>
            <Button variant="ghost" size="sm" onClick={() => shiftWeek(-7)}>
              <ChevronLeft size={18} />
            </Button>
            <span className="font-medium text-neutral-700 text-sm min-w-[140px] text-center">
              {label}
            </span>
            <Button variant="ghost" size="sm" onClick={() => shiftWeek(7)}>
              <ChevronRight size={18} />
            </Button>
          </>
        )}
        {showExport && hasBlocks && (
          <>
            <Button variant="secondary" size="sm" onClick={handleExport}>
              <FileSpreadsheet size={16} className="mr-1" />
              Export Excel
            </Button>
            <Button variant="ghost" size="sm" onClick={() => window.print()}>
              <Printer size={16} className="mr-1" />
              Imprimer
            </Button>
          </>
        )}
      </div>
    </div>
  );

  if (!hasBlocks && emptyMessage) {
    return (
      <div className="space-y-4">
        {weekToolbar}
        <Card className="text-center py-10">
          <p className="text-neutral-600 text-sm">{emptyMessage}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {weekToolbar}

      <div
        id="edt-print-area"
        className="bg-white border border-neutral-200 rounded-xl shadow-card overflow-hidden block print:shadow-none print:rounded-none print:border-neutral-300"
      >
        <div className="border-b border-neutral-200 bg-primary-50 px-4 py-3 text-center">
          <p className="text-left text-xs font-bold text-primary-700 float-left">{meta.institution}</p>
          <p className="text-right text-xs text-neutral-600 float-right">
            MASSE HORAIRE/SEMAINE : <strong className="text-neutral-800">{displayMeta.masseHoraire}</strong>
          </p>
          <div className="clear-both" />
          <h2 className="text-sm font-bold uppercase tracking-wide mt-2 text-neutral-800">
            {meta.title}
          </h2>
          <p className="text-xs font-semibold text-primary-600 mt-1">PÉRIODE : {periodLabel}</p>
        </div>

        <div className="grid grid-cols-2 border-b border-neutral-200 text-[11px] bg-white">
          <div className="p-3 border-r border-neutral-200 space-y-1">
            <p>
              <span className="font-semibold">Année de Formation :</span> {meta.anneeFormation}
            </p>
            <p>
              <span className="font-semibold">Groupe :</span>{' '}
              <strong>{meta.groupe}</strong>
            </p>
          </div>
          <div className="p-3 space-y-2">
            <p>
              <span className="font-semibold">NIVEAU :</span> {meta.niveau || '—'}
            </p>
            <p>
              <span className="font-semibold">MODE DE FORMATION :</span> {meta.modeFormation}
            </p>
            <div className="flex gap-6 mt-2">
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    'inline-block w-4 h-4 border-2 border-primary-400 rounded-sm',
                    meta.annee === '1' && 'bg-primary-400'
                  )}
                />
                1ère Année
              </span>
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    'inline-block w-4 h-4 border-2 border-primary-400 rounded-sm',
                    meta.annee === '2' && 'bg-primary-400'
                  )}
                />
                2ème Année
              </span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse table-fixed min-w-[860px]">
            <colgroup>
              <col className={dayColClass} />
              <col className={kindColClass} />
            </colgroup>
            <thead>
              <TimeHeaderRow />
            </thead>
            <tbody>
              {EDT_DAYS.map((day, dayIndex) =>
                EDT_ROW_LABELS.map((rowKind, rowIdx) => (
                  <EdtDataRow
                    key={`${day}-${rowKind}`}
                    dayIndex={dayIndex}
                    dayLabel={day}
                    rowKind={rowKind}
                    isFirstRowOfDay={rowIdx === 0}
                    blocks={blocks}
                    editableBlockIds={editableBlockIds}
                    manualBlockIds={manualBlockIds}
                    onEditBlock={onEditBlock}
                    showEditChrome={showEditChrome}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-3 py-2 border-t border-neutral-200 bg-neutral-50 text-[10px] text-neutral-500 flex flex-wrap gap-4">
          <span>S1 : 08h30–10h50</span>
          <span>S2 : 11h10–13h30</span>
          <span>S3 : 13h30–15h50</span>
          <span>S4 : 16h10–18h30</span>
          <span>Pauses : 20 min (10h50–11h10 et 15h50–16h10)</span>
        </div>
      </div>

      <div className="lg:hidden space-y-4 print:hidden">
        <Card className="text-center !py-3">
          <p className="text-xs font-bold">{meta.institution}</p>
          <p className="text-sm font-bold mt-1">{meta.groupe}</p>
          <p className="text-xs mt-1">{periodLabel}</p>
        </Card>
        {EDT_DAYS.map((day, dayIndex) => {
          const dayBlocks = blocks.filter((b) => b.day === dayIndex);
          return (
            <Card key={day}>
              <h3 className="font-bold text-neutral-800 border-b border-neutral-200 pb-2 mb-3">
                {day}
              </h3>
              {dayBlocks.length === 0 ? (
                <p className="text-sm text-neutral-400">—</p>
              ) : (
                dayBlocks.map((b) => {
                  const isManual = manualBlockIds?.has(b.id) || b.manual;
                  const canEdit = editableBlockIds?.has(b.id) && onEditBlock;
                  const editChrome = showEditChrome && canEdit;
                  return (
                    <div
                      key={b.id}
                      className={cn(
                        'py-3 border-t border-neutral-100 first:border-0 first:pt-0 text-sm text-center',
                        b.highlight && `${edtHighlightClass} -mx-5 px-5 rounded`,
                        showEditChrome && isManual && 'bg-amber-50 border-amber-200',
                        canEdit && 'cursor-pointer',
                        editChrome && 'active:bg-neutral-50'
                      )}
                      onClick={canEdit ? () => onEditBlock(b) : undefined}
                    >
                      <p className="text-[10px] text-neutral-500 font-bold">
                        {getBlockTimeRange(b)}
                      </p>
                      <p className="font-bold mt-1">{b.module}</p>
                      <p className="text-neutral-700 mt-1">{b.formateur}</p>
                      <p className="text-neutral-600 italic">{b.salle}</p>
                      {editChrome && (
                        <p className="text-xs text-primary mt-2">Appuyer pour modifier</p>
                      )}
                    </div>
                  );
                })
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
