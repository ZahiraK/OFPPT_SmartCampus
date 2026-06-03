import type { LucideIcon } from 'lucide-react';
import type { CoursResourceType } from '@/types';
import { cn } from '@/lib/utils';

export type ResourceTabId = CoursResourceType;

export interface ResourceTabItem {
  id: ResourceTabId;
  label: string;
  icon: LucideIcon;
  count?: number;
}

interface ResourceTypeTabsProps {
  tabs: ResourceTabItem[];
  active: ResourceTabId;
  onChange: (id: ResourceTabId) => void;
  ariaLabel?: string;
}

export function ResourceTypeTabs({ tabs, active, onChange, ariaLabel }: ResourceTypeTabsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={ariaLabel}>
      {tabs.map(({ id, label, icon: Icon, count }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={active === id}
          onClick={() => onChange(id)}
          className={cn(
            'inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors',
            active === id
              ? 'bg-primary-400 text-white border border-primary-400 shadow-sm'
              : 'bg-white text-neutral-800 border border-neutral-200 hover:border-neutral-300'
          )}
        >
          <Icon size={18} strokeWidth={2} className={active === id ? 'text-white' : 'text-neutral-700'} />
          <span>{label}</span>
          {count !== undefined && count > 0 && (
            <span
              className={cn(
                'min-w-[1.25rem] h-5 px-1 rounded-full text-[11px] font-bold flex items-center justify-center',
                active === id ? 'bg-white/25 text-white' : 'bg-neutral-100 text-neutral-600'
              )}
            >
              {count > 9 ? '9+' : count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
