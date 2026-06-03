import { Users, Check } from 'lucide-react';
import type { FormateurClass } from '@/lib/formateurClasses';
import { cn } from '@/lib/utils';

interface ClassSelectCardProps {
  classroom: FormateurClass;
  selected?: boolean;
  onSelect: (classroom: FormateurClass) => void;
}

export function ClassSelectCard({ classroom, selected, onSelect }: ClassSelectCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(classroom)}
      className={cn(
        'group w-full text-left rounded-xl overflow-hidden bg-white shadow-card transition-all duration-200 border',
        selected
          ? 'border-primary-400 ring-2 ring-primary-400/30 shadow-card-hover'
          : 'border-neutral-100 hover:border-primary-200 hover:shadow-card-hover'
      )}
    >
      <div className="h-24 relative" style={{ backgroundColor: classroom.color }}>
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-black/10" />
        {selected && (
          <span className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/95 flex items-center justify-center text-primary-500">
            <Check size={16} strokeWidth={3} />
          </span>
        )}
        <div className="absolute bottom-3 left-4 right-4">
          <p className="text-white/90 text-[10px] font-medium uppercase tracking-wider">
            {classroom.filiere}
          </p>
          <p className="text-white text-2xl font-extrabold tracking-tight drop-shadow-sm">
            {classroom.code}
          </p>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-neutral-800 text-sm leading-snug line-clamp-2 min-h-[2.5rem] group-hover:text-primary-600 transition-colors">
          {classroom.title}
        </h3>
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-neutral-100">
          <span className="flex items-center gap-1.5 text-xs text-neutral-500">
            <Users size={14} className="text-neutral-400" />
            {classroom.stagiaireCount} stagiaires
          </span>
          <span className="text-xs text-neutral-400">{classroom.resourcesCount} ressources</span>
        </div>
      </div>
    </button>
  );
}
