import { Link } from 'react-router-dom';
import { Users, ChevronRight } from 'lucide-react';
import type { FormateurClass } from '@/lib/formateurClasses';
import { cn } from '@/lib/utils';

interface ClassCardProps {
  classroom: FormateurClass;
}

export function ClassCard({ classroom }: ClassCardProps) {
  return (
    <Link
      to={`/formateur/classes/${classroom.id}`}
      className="group block rounded-xl overflow-hidden bg-white shadow-card hover:shadow-card-hover transition-all duration-200 border border-neutral-100 hover:border-primary-200"
    >
      <div className="h-24 relative" style={{ backgroundColor: classroom.color }}>
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-black/10" />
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
          <span
            className={cn(
              'text-xs font-semibold',
              classroom.presenceRate >= 90 ? 'text-success' : 'text-warning'
            )}
          >
            {classroom.presenceRate}% présence
          </span>
        </div>
        {classroom.nextSession && (
          <p className="text-[10px] text-neutral-400 mt-2 truncate">{classroom.nextSession}</p>
        )}
      </div>
      <div className="px-4 pb-3 flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
        <ChevronRight size={18} className="text-primary-400" />
      </div>
    </Link>
  );
}
