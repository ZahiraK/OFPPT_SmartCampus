import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Printer, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { getWeekRange } from '@/lib/utils';
import { exportEdtToExcel } from '@/lib/edtExport';
import {
  DEFAULT_EDT_META,
  EDT_COLUMNS,
  EDT_DAYS,
  EDT_ROW_LABELS,
  formatEdtWeekPeriod,
  getBlockTimeRange,
  getCellValue,
  getDayRowSegments,
  getEdtBlocksForWeek,
  type EdtRowKind,
} from '@/lib/edtTimetable';
import { cn } from '@/lib/utils';
import { PageBackButton } from '@/components/shared/PageBackButton';

const cellBorder = 'border border-black';
const highlightBg = 'bg-[#BDD7EE]';

function TimeHeaderRow() {
  return (
    <tr>
      <th className={cn(cellBorder, 'bg-neutral-100 w-14')} />
      <th className={cn(cellBorder, 'bg-neutral-100 w-[72px]')} />
      {EDT_COLUMNS.map((col) => (
        <th
          key={col.id}
          className={cn(
            cellBorder,
            'p-2 text-[11px] font-bold text-neutral-900 whitespace-pre-line leading-tight',
            col.type === 'break'
              ? 'bg-neutral-200 w-10 min-w-[40px] text-[9px] text-neutral-600'
              : 'bg-neutral-100 min-w-[100px]'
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
}: {
  dayIndex: number;
  dayLabel: string;
  rowKind: EdtRowKind;
  isFirstRowOfDay: boolean;
  blocks: ReturnType<typeof getEdtBlocksForWeek>;
}) {
  const segments = getDayRowSegments(dayIndex, blocks);

  return (
    <tr>
      {isFirstRowOfDay && (
        <th
          rowSpan={3}
          className={cn(
            cellBorder,
            'bg-neutral-50 p-2 text-xs font-bold text-neutral-900 align-middle text-center'
          )}
        >
          {dayLabel}
        </th>
      )}
      <th
        className={cn(
          cellBorder,
          'bg-neutral-50 p-2 text-[11px] font-bold text-neutral-700 text-left align-middle'
        )}
      >
        {rowKind}
      </th>
      {segments.map((seg, i) => {
        if (seg.kind === 'break') {
          return (
            <td
              key={`brk-${i}`}
              className={cn(cellBorder, 'bg-neutral-200 w-10 min-w-[40px]')}
            />
          );
        }
        if (seg.kind === 'empty') {
          return (
            <td
              key={`empty-${i}`}
              className={cn(cellBorder, 'min-h-[36px] bg-white')}
            />
          );
        }
        const { block, colSpan } = seg;
        return (
          <td
            key={`${block.id}-${rowKind}`}
            colSpan={colSpan}
            className={cn(
              cellBorder,
              'p-2 text-[11px] text-center align-middle leading-snug',
              block.highlight ? highlightBg : 'bg-white',
              rowKind === 'Module' && 'font-bold text-neutral-900'
            )}
          >
            {getCellValue(block, rowKind)}
          </td>
        );
      })}
    </tr>
  );
}

export function EdtPage() {
  const [weekBase, setWeekBase] = useState(new Date());
  const { start, label } = getWeekRange(weekBase);
  const blocks = useMemo(() => getEdtBlocksForWeek(), []);
  const meta = DEFAULT_EDT_META;
  const periodLabel = formatEdtWeekPeriod(start);

  const handleExport = () => {
    try {
      exportEdtToExcel(blocks, meta, periodLabel);
      toast.success('Fichier Excel téléchargé');
    } catch {
      toast.error('Erreur lors de l\'export Excel');
    }
  };

  return (
    <div className="space-y-4">
      <PageBackButton fallbackTo="/stagiaire/dashboard" className="mb-0 print:hidden" />
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="text-xl font-bold text-neutral-800">Emploi du temps</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setWeekBase(new Date(weekBase.getTime() - 7 * 86400000))}>
            <ChevronLeft size={18} />
          </Button>
          <span className="font-medium text-neutral-700 text-sm min-w-[140px] text-center">{label}</span>
          <Button variant="ghost" size="sm" onClick={() => setWeekBase(new Date(weekBase.getTime() + 7 * 86400000))}>
            <ChevronRight size={18} />
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExport}>
            <FileSpreadsheet size={16} className="mr-1" />
            Export Excel
          </Button>
          <Button variant="ghost" size="sm" onClick={() => window.print()}>
            <Printer size={16} className="mr-1" />
            Imprimer
          </Button>
        </div>
      </div>

      <div
        id="edt-print-area"
        className="bg-white border border-black shadow-sm hidden md:block print:shadow-none print:border-black"
      >
        {/* En-tête OFPPT */}
        <div className="border-b border-black px-4 py-3 text-center">
          <p className="text-left text-xs font-bold float-left">{meta.institution}</p>
          <p className="text-right text-xs float-right">
            MASSE HORAIRE/SEMAINE : <strong>{meta.masseHoraire}</strong>
          </p>
          <div className="clear-both" />
          <h2 className="text-sm font-bold uppercase tracking-wide mt-2">{meta.title}</h2>
          <p className="text-xs font-bold mt-1">PÉRIODE : {periodLabel}</p>
        </div>

        <div className="grid grid-cols-2 border-b border-black text-[11px]">
          <div className="p-3 border-r border-black space-y-1">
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
                    'inline-block w-4 h-4 border-2 border-black',
                    meta.annee === '1' && 'bg-black'
                  )}
                />
                1ère Année
              </span>
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    'inline-block w-4 h-4 border-2 border-black',
                    meta.annee === '2' && 'bg-black'
                  )}
                />
                2ème Année
              </span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse table-fixed min-w-[820px]">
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
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-3 py-2 border-t border-black text-[10px] text-neutral-600 flex flex-wrap gap-4">
          <span>S1 : 08h30–10h50</span>
          <span>S2 : 11h10–13h30</span>
          <span>S3 : 13h30–15h50</span>
          <span>S4 : 16h10–18h30</span>
          <span>Pauses : 20 min (10h50–11h10 et 15h50–16h10)</span>
        </div>
      </div>

      {/* Mobile */}
      <div className="md:hidden space-y-4 print:hidden">
        <Card className="text-center !py-3">
          <p className="text-xs font-bold">{meta.institution}</p>
          <p className="text-sm font-bold mt-1">{meta.groupe}</p>
          <p className="text-xs mt-1">{periodLabel}</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={handleExport}>
            <FileSpreadsheet size={16} className="mr-1" />
            Export Excel
          </Button>
        </Card>
        {EDT_DAYS.map((day, dayIndex) => {
          const dayBlocks = blocks.filter((b) => b.day === dayIndex);
          return (
            <Card key={day}>
              <h3 className="font-bold text-neutral-800 border-b border-neutral-200 pb-2 mb-3">{day}</h3>
              {dayBlocks.length === 0 ? (
                <p className="text-sm text-neutral-400">—</p>
              ) : (
                dayBlocks.map((b) => (
                  <div
                    key={b.id}
                    className={cn(
                      'py-3 border-t border-neutral-100 first:border-0 first:pt-0 text-sm text-center',
                      b.highlight && 'bg-[#BDD7EE] -mx-5 px-5 rounded'
                    )}
                  >
                    <p className="text-[10px] text-neutral-500 font-bold">{getBlockTimeRange(b)}</p>
                    <p className="font-bold mt-1">{b.module}</p>
                    <p className="text-neutral-700 mt-1">{b.formateur}</p>
                    <p className="text-neutral-600 italic">{b.salle}</p>
                  </div>
                ))
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
