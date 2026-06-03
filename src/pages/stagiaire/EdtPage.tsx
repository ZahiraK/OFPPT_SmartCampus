import { Fragment, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { getWeekRange } from '@/lib/utils';
import { getDemoSessionsForWeek } from '@/lib/demoData';
import { DAYS, TIME_SLOTS } from '@/lib/constants';
import type { Session } from '@/types';

const typeBadge = (type: Session['type']) => {
  if (type === 'online') return { variant: 'info' as const, className: '!bg-purple-100 !text-purple-700' };
  if (type === 'langues') return { variant: 'warning' as const };
  return { variant: 'info' as const };
};

export function EdtPage() {
  const [weekBase, setWeekBase] = useState(new Date());
  const { label } = getWeekRange(weekBase);
  const sessions = getDemoSessionsForWeek();

  const getSession = (dayIdx: number, hour: number) =>
    sessions.find((s) => {
      const d = new Date(s.dateTime);
      const wd = d.getDay() === 0 ? 6 : d.getDay() - 1;
      return wd === dayIdx && d.getHours() === hour;
    });

  return (
    <div>
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Emploi du temps</h1>
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="sm" onClick={() => setWeekBase(new Date(weekBase.getTime() - 7 * 86400000))}>
          <ChevronLeft size={18} />
        </Button>
        <span className="font-medium text-neutral-700">{label}</span>
        <Button variant="ghost" size="sm" onClick={() => setWeekBase(new Date(weekBase.getTime() + 7 * 86400000))}>
          <ChevronRight size={18} />
        </Button>
      </div>

      <div className="hidden lg:grid grid-cols-7 gap-2">
        <div />
        {DAYS.map((d) => (
          <div key={d} className="text-center text-xs font-semibold text-neutral-500 py-2">{d}</div>
        ))}
        {TIME_SLOTS.map((hour) => (
          <Fragment key={hour}>
            <div className="text-xs text-neutral-400 py-2 pr-2 text-right">{hour}h</div>
            {DAYS.map((_, dayIdx) => {
              const sess = getSession(dayIdx, hour);
              return (
                <div key={`${dayIdx}-${hour}`} className="min-h-[72px] p-1">
                  {sess ? (
                    <Card className="!p-2 h-full text-xs">
                      <p className="font-bold text-neutral-800 line-clamp-1">{sess.moduleName}</p>
                      <p className="text-neutral-500">{sess.formateurName}</p>
                      <p className="text-neutral-400">{sess.salle}</p>
                      <Badge {...typeBadge(sess.type)} className="mt-1">{sess.type}</Badge>
                    </Card>
                  ) : (
                    <div className="h-full rounded-lg border border-dashed border-neutral-200" />
                  )}
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>

      <div className="lg:hidden space-y-4">
        {DAYS.map((day, dayIdx) => {
          const daySessions = sessions.filter((s) => {
            const d = new Date(s.dateTime);
            return (d.getDay() === 0 ? 6 : d.getDay() - 1) === dayIdx;
          });
          return (
            <Card key={day}>
              <h3 className="font-bold text-neutral-800 mb-3">{day}</h3>
              {daySessions.length === 0 ? (
                <p className="text-sm text-neutral-400">Aucune séance</p>
              ) : (
                daySessions.map((s) => (
                  <div key={s.id} className="py-2 border-t border-neutral-100 first:border-0 first:pt-0">
                    <p className="text-xs text-neutral-500">
                      {new Date(s.dateTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <p className="font-bold">{s.moduleName}</p>
                    <Badge {...typeBadge(s.type)}>{s.type}</Badge>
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
