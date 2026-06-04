import { AlertTriangle, CheckCircle2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

interface EdtWeekStatusBannerProps {
  publishedCount: number;
  draftCount: number;
  totalCount: number;
  missingCount: number;
  isWeekComplete: boolean;
  weekLabel: string;
  onImport: () => void;
}

export function EdtWeekStatusBanner({
  publishedCount,
  draftCount,
  totalCount,
  missingCount,
  isWeekComplete,
  weekLabel,
  onImport,
}: EdtWeekStatusBannerProps) {
  const pct = totalCount > 0 ? Math.round((publishedCount / totalCount) * 100) : 0;

  return (
    <div
      className={cn(
        'rounded-xl border px-4 py-3 flex flex-wrap items-center gap-3',
        isWeekComplete
          ? 'border-green-200 bg-green-50'
          : missingCount > 0 || draftCount > 0
            ? 'border-amber-200 bg-amber-50'
            : 'border-neutral-200 bg-neutral-50'
      )}
    >
      {isWeekComplete ? (
        <CheckCircle2 size={20} className="text-success shrink-0" />
      ) : (
        <AlertTriangle size={20} className="text-warning shrink-0" />
      )}
      <div className="flex-1 min-w-[200px]">
        <p className="text-sm font-semibold text-neutral-800">
          {isWeekComplete
            ? `Semaine à jour — ${weekLabel}`
            : `Publication — ${weekLabel}`}
        </p>
        <p className="text-xs text-neutral-600 mt-0.5">
          {publishedCount}/{totalCount} classes publiées
          {draftCount > 0 && ` · ${draftCount} brouillon${draftCount > 1 ? 's' : ''}`}
          {missingCount > 0 &&
            ` · ${missingCount} sans EDT`}
        </p>
        <div className="mt-2 h-1.5 rounded-full bg-white/80 overflow-hidden max-w-xs">
          <div
            className={cn(
              'h-full rounded-full transition-all',
              isWeekComplete ? 'bg-success' : 'bg-primary-400'
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      {!isWeekComplete && missingCount > 0 && (
        <Button variant="secondary" size="sm" onClick={onImport}>
          <Upload size={14} className="mr-1" />
          Importer
        </Button>
      )}
    </div>
  );
}
