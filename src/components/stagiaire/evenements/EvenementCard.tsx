import { Calendar, MapPin } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import {
  evenementRelativeLabel,
  formatEvenementDateLong,
  formatEvenementTime,
  poleLabel,
} from '@/lib/evenements';
import type { Evenement } from '@/types';

interface EvenementCardProps {
  event: Evenement;
  compact?: boolean;
}

export function EvenementCard({ event, compact }: EvenementCardProps) {
  const d = new Date(event.date);
  const time = formatEvenementTime(d);
  const relative = evenementRelativeLabel(d);

  if (compact) {
    return (
      <Card className="flex gap-3 items-center overflow-hidden !p-2">
        {event.posterUrl ? (
          <img
            src={event.posterUrl}
            alt=""
            className="w-12 h-16 object-cover rounded-md shrink-0 border border-neutral-100"
          />
        ) : (
          <div className="shrink-0 w-12 text-center rounded-lg bg-primary-50 border border-primary-100 py-2">
            <p className="text-lg font-bold text-primary-500 leading-none">
              {d.toLocaleDateString('fr-FR', { day: '2-digit' })}
            </p>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-neutral-800 truncate text-sm">{event.title}</p>
          <p className="text-xs text-neutral-500 mt-0.5">{relative}</p>
        </div>
      </Card>
    );
  }

  if (event.posterUrl) {
    return (
      <Card className="h-full flex flex-col !p-0 overflow-hidden shadow-card hover:shadow-card-hover transition-shadow">
        <div className="relative aspect-[3/4] bg-neutral-100">
          <img
            src={event.posterUrl}
            alt={event.title}
            className="absolute inset-0 w-full h-full object-cover"
            loading="lazy"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-neutral-900/90 via-neutral-900/50 to-transparent pt-16 pb-4 px-4 text-white">
            <Badge variant="info" className="!bg-white/20 !text-white mb-2">
              {relative}
            </Badge>
            <h3 className="font-bold text-base leading-snug line-clamp-2">{event.title}</h3>
            <p className="text-xs text-white/90 mt-2 flex items-start gap-1.5">
              <Calendar size={13} className="shrink-0 mt-0.5" />
              <span>
                {formatEvenementDateLong(d)}
                {time ? ` · ${time}` : ''}
              </span>
            </p>
            {event.location && (
              <p className="text-xs text-white/85 flex items-start gap-1.5 mt-1">
                <MapPin size={13} className="shrink-0 mt-0.5" />
                {event.location}
              </p>
            )}
          </div>
        </div>
        <div className="p-4 bg-white flex-1 flex flex-col min-h-0">
          {event.poleId && (
            <Badge variant="neutral" className="w-fit mb-2">
              {poleLabel(event.poleId)}
            </Badge>
          )}
          <p className="text-sm text-neutral-600 leading-relaxed line-clamp-3">{event.description}</p>
        </div>
      </Card>
    );
  }

  const day = d.toLocaleDateString('fr-FR', { day: '2-digit' });
  const month = d.toLocaleDateString('fr-FR', { month: 'short' });

  return (
    <Card className="h-full flex flex-col !p-0 overflow-hidden">
      <div className="bg-gradient-to-br from-primary-400/90 to-primary-500 px-5 py-4 text-white shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-3xl font-bold leading-none">{day}</p>
            <p className="text-sm uppercase tracking-wide opacity-90 mt-1">{month}</p>
            {time && <p className="text-xs mt-2 opacity-80">{time}</p>}
          </div>
          <Badge variant="info" className="!bg-white/20 !text-white shrink-0">
            {relative}
          </Badge>
        </div>
      </div>
      <div className="flex-1 flex flex-col p-5 min-w-0">
        <h3 className="font-bold text-neutral-800 text-lg leading-snug mb-2">{event.title}</h3>
        {event.poleId && (
          <Badge variant="neutral" className="w-fit mb-3">
            {poleLabel(event.poleId)}
          </Badge>
        )}
        <p className="text-sm text-neutral-500 flex items-start gap-1.5">
          <Calendar size={14} className="shrink-0 mt-0.5" />
          <span>
            {formatEvenementDateLong(d)}
            {time ? ` · ${time}` : ''}
          </span>
        </p>
        {event.location && (
          <p className="text-sm text-neutral-500 flex items-start gap-1.5 mt-2">
            <MapPin size={14} className="shrink-0 mt-0.5" />
            {event.location}
          </p>
        )}
        <p className="text-sm text-neutral-600 mt-4 leading-relaxed flex-1">{event.description}</p>
      </div>
    </Card>
  );
}
