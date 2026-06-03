import { BookOpen, Bell } from 'lucide-react';
import type { StagiaireModule } from '@/lib/stagiaireModules';
import { cn } from '@/lib/utils';

interface ModuleCardProps {
  module: StagiaireModule;
  resourceCount: number;
  unreadCount: number;
  onClick: () => void;
}

export function ModuleCard({ module, resourceCount, unreadCount, onClick }: ModuleCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full text-left rounded-xl overflow-hidden bg-white shadow-card hover:shadow-card-hover transition-all duration-200 border border-neutral-100 hover:border-primary-200 relative"
    >
      {unreadCount > 0 && (
        <span
          className="absolute top-3 right-3 z-10 flex items-center gap-1 min-w-[1.5rem] h-6 px-1.5 rounded-full bg-danger text-white text-[11px] font-bold shadow-sm"
          title="Nouveautés"
        >
          <Bell size={12} className="shrink-0" />
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
      <div className="h-28 relative" style={{ backgroundColor: module.color }}>
        <div className="absolute inset-0 bg-gradient-to-br from-white/15 to-black/15" />
        <div className="absolute bottom-3 left-4 right-4">
          <p className="text-white/90 text-[10px] font-medium uppercase tracking-wider flex items-center gap-1">
            <BookOpen size={12} />
            Module
          </p>
          <p className="text-white text-2xl font-extrabold tracking-tight drop-shadow-sm">
            {module.shortLabel}
          </p>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-neutral-800 text-sm leading-snug line-clamp-2 min-h-[2.5rem] group-hover:text-primary-600 transition-colors">
          {module.name}
        </h3>
        <p className={cn('text-xs mt-2', unreadCount > 0 ? 'text-danger font-medium' : 'text-neutral-400')}>
          {unreadCount > 0
            ? `${unreadCount} nouvelle${unreadCount > 1 ? 's' : ''} publication${unreadCount > 1 ? 's' : ''}`
            : `${resourceCount} ressource${resourceCount !== 1 ? 's' : ''}`}
        </p>
      </div>
    </button>
  );
}
