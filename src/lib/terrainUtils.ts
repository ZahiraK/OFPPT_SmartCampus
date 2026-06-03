const WEEKDAYS_SHORT = ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'] as const;

const MONTHS_FR = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
] as const;

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Première date réservable : demain (pas aujourd’hui ni le passé). */
export function getMinReservationDate(): Date {
  const min = startOfDay(new Date());
  min.setDate(min.getDate() + 1);
  return min;
}

export function isDateBeforeMin(date: Date, minDate: Date): boolean {
  return startOfDay(date).getTime() < startOfDay(minDate).getTime();
}

export function isSameDay(a: Date, b: Date): boolean {
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

export function formatReservationDate(date: Date): string {
  return date.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export interface CalendarDay {
  date: Date;
  inCurrentMonth: boolean;
  disabled: boolean;
}

export function buildCalendarMonth(viewMonth: Date, minDate: Date): CalendarDay[] {
  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: CalendarDay[] = [];

  for (let i = 0; i < startOffset; i++) {
    const d = new Date(year, month, -startOffset + i + 1);
    cells.push({
      date: d,
      inCurrentMonth: false,
      disabled: true,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    cells.push({
      date,
      inCurrentMonth: true,
      disabled: isDateBeforeMin(date, minDate),
    });
  }

  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1]!.date;
    const d = new Date(last);
    d.setDate(d.getDate() + 1);
    cells.push({
      date: d,
      inCurrentMonth: false,
      disabled: true,
    });
  }

  return cells;
}

export function getMonthLabel(viewMonth: Date): string {
  return `${MONTHS_FR[viewMonth.getMonth()]} ${viewMonth.getFullYear()}`;
}

export { WEEKDAYS_SHORT, MONTHS_FR };
