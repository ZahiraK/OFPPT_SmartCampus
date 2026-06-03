import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  buildCalendarMonth,
  getMinReservationDate,
  getMonthLabel,
  isSameDay,
  startOfDay,
  WEEKDAYS_SHORT,
} from '@/lib/terrainUtils';

interface TerrainCalendarProps {
  selectedDate: Date | null;
  onSelectDate: (date: Date) => void;
}

export function TerrainCalendar({ selectedDate, onSelectDate }: TerrainCalendarProps) {
  const minDate = useMemo(() => getMinReservationDate(), []);
  const [viewMonth, setViewMonth] = useState(
    () => new Date(minDate.getFullYear(), minDate.getMonth(), 1)
  );

  const days = useMemo(() => buildCalendarMonth(viewMonth, minDate), [viewMonth, minDate]);

  const minMonth = new Date(minDate.getFullYear(), minDate.getMonth(), 1);
  const canGoPrev =
    viewMonth.getFullYear() > minMonth.getFullYear() ||
    (viewMonth.getFullYear() === minMonth.getFullYear() && viewMonth.getMonth() > minMonth.getMonth());

  return (
    <div className="select-none max-w-[260px] mx-auto rounded-xl border border-neutral-100 bg-neutral-50/60 p-3">
      <div className="flex items-center justify-between mb-2">
        <button
          type="button"
          onClick={() => canGoPrev && setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
          disabled={!canGoPrev}
          className="p-1 rounded-md hover:bg-white disabled:opacity-30"
          aria-label="Mois précédent"
        >
          <ChevronLeft size={16} />
        </button>
        <p className="text-xs font-semibold text-neutral-700 capitalize">{getMonthLabel(viewMonth)}</p>
        <button
          type="button"
          onClick={() => setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
          className="p-1 rounded-md hover:bg-white"
          aria-label="Mois suivant"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-0.5 mb-0.5">
        {WEEKDAYS_SHORT.map((d) => (
          <div key={d} className="h-6 flex items-center justify-center text-[10px] font-medium text-neutral-400">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {days.map((cell) => {
          const isSelected = selectedDate && isSameDay(cell.date, selectedDate);

          return (
            <button
              key={cell.date.toISOString()}
              type="button"
              disabled={cell.disabled}
              onClick={() => onSelectDate(startOfDay(cell.date))}
              className={cn(
                'h-7 w-full rounded-md text-xs font-medium transition-colors',
                !cell.inCurrentMonth && 'invisible',
                cell.inCurrentMonth && !cell.disabled && 'text-neutral-700 hover:bg-white',
                cell.disabled && 'text-neutral-300 cursor-not-allowed',
                isSelected && 'bg-primary-400 text-white hover:bg-primary-500'
              )}
            >
              {cell.inCurrentMonth ? cell.date.getDate() : ''}
            </button>
          );
        })}
      </div>

      <p className="text-[10px] text-neutral-400 text-center mt-2">À partir de demain</p>
    </div>
  );
}
