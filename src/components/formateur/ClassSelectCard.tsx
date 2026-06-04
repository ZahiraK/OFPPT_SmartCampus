import { Users, Check } from 'lucide-react';
import type { FormateurClass } from '@/lib/formateurClasses';
import { cn } from '@/lib/utils';

interface ClassSelectCardProps {
  classroom: FormateurClass;
  selected?: boolean;
  onSelect: (classroom: FormateurClass) => void;
}

/** Rectangle cliquable — nom du groupe (code) en grand. */
export function ClassSelectCard({ classroom, selected, onSelect }: ClassSelectCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(classroom)}
      className={cn(
        'group w-full text-left rounded-xl overflow-hidden bg-white shadow-card transition-all duration-200 border',
        selected
          ? 'border-primary-400 ring-2 ring-primary-400/30 shadow-card-hover'
          : 'border-neutral-200 hover:border-primary-200 hover:shadow-card-hover'
      )}
    >
      <div
        className="min-h-[7.5rem] flex flex-col justify-center px-5 py-4 relative"
        style={{ backgroundColor: classroom.color }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-white/15 to-black/15" />
        {selected && (
          <span className="absolute top-3 right-3 z-10 w-7 h-7 rounded-full bg-white/95 flex items-center justify-center text-primary-500">
            <Check size={16} strokeWidth={3} />
          </span>
        )}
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
        <span className="text-xs text-neutral-400">{classroom.resourcesCount} ressources</span>
      </div>
    </button>
  );
}
