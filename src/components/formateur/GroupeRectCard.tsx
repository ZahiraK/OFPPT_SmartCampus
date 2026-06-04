import { Link } from 'react-router-dom';
import { Users, Upload, ChevronRight } from 'lucide-react';
import type { FormateurClass } from '@/lib/formateurClasses';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n';

interface GroupeRectCardProps {
  classroom: FormateurClass;
  /** Afficher les actions rapides (upload) sous la carte */
  showQuickActions?: boolean;
}

/** Carte rectangle — nom du groupe en évidence (style Classroom). */
export function GroupeRectCard({ classroom, showQuickActions = true }: GroupeRectCardProps) {
  return (
    <div className="flex flex-col rounded-xl overflow-hidden bg-white border border-neutral-200 shadow-card hover:shadow-card-hover hover:border-primary-200 transition-all">
      <Link
        to={`/formateur/classes/${classroom.id}`}
        className="group block flex-1 min-h-[7.5rem]"
      >
        <div
          className="h-full min-h-[7.5rem] flex flex-col justify-center px-5 py-4 relative"
          style={{ backgroundColor: classroom.color }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-white/15 to-black/15" />
          <div className="relative z-10">
            <p className="text-white/85 text-[10px] font-semibold uppercase tracking-widest">
              {classroom.filiere}
            </p>
            <p className="text-white text-2xl sm:text-3xl font-extrabold tracking-tight mt-1 leading-none">
              {classroom.code}
            </p>
            <p className="text-white/90 text-xs mt-2 line-clamp-2 font-medium">{classroom.title}</p>
          </div>
        </div>
        <div className="px-4 py-3 flex items-center justify-between border-t border-neutral-100 bg-neutral-50/80">
          <span className="flex items-center gap-1.5 text-xs text-neutral-600">
            <Users size={14} className="text-neutral-400" />
            {classroom.stagiaireCount} stagiaires
          </span>
          <span
            className={cn(
              'text-xs font-semibold',
              classroom.presenceRate >= 90 ? 'text-success' : 'text-warning'
            )}
          >
            {classroom.presenceRate}% présence
          </span>
          <ChevronRight
            size={18}
            className="text-primary-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
          />
        </div>
      </Link>
      {showQuickActions && (
        <div className="px-3 pb-3 flex flex-wrap gap-2">
          <Link
            to={`/formateur/upload?class=${classroom.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-500 px-2 py-1 rounded-lg hover:bg-primary-50"
          >
            <Upload size={14} />
            {t.nav.uploadCours}
          </Link>
        </div>
      )}
    </div>
  );
}
