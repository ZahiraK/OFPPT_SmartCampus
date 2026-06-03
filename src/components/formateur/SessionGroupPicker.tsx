import { useMemo, useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { Session } from '@/types';

interface SessionGroupPickerProps {
  sessions: Session[];
  selectedId: string | null;
  onSelect: (session: Session) => void;
}

function groupName(s: Session): string {
  return s.groupeName ?? s.groupeId;
}

function optionLabel(s: Session): string {
  const date = new Date(s.dateTime).toLocaleString('fr-FR', {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${groupName(s)} — ${s.moduleName} — ${date}`;
}

export function SessionGroupPicker({ sessions, selectedId, onSelect }: SessionGroupPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = sessions.find((s) => s.id === selectedId);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) => groupName(s).toLowerCase().startsWith(q));
  }, [sessions, query]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const pick = (s: Session) => {
    onSelect(s);
    setOpen(false);
    setQuery('');
  };

  const displayValue = open
    ? query !== ''
      ? query
      : selected
        ? optionLabel(selected)
        : ''
    : selected
      ? optionLabel(selected)
      : '';

  return (
    <div className="relative mb-4 max-w-xl" ref={containerRef}>
      <label className="block text-sm font-medium text-neutral-700 mb-1.5">
        {t.presence.selectGroupSession}
      </label>

      <div className="relative">
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          value={displayValue}
          placeholder={t.presence.searchGroupPlaceholder}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={(e) => {
            setOpen(true);
            requestAnimationFrame(() => e.currentTarget.select());
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
              setQuery('');
            }
            if (e.key === 'Enter' && filtered[0]) {
              e.preventDefault();
              pick(filtered[0]);
            }
          }}
          className={cn(
            'w-full h-10 pl-3 pr-10 rounded-lg border border-neutral-200 bg-white text-sm',
            'focus:border-primary-400 focus:ring-1 focus:ring-primary-400/30 focus:outline-none',
            open && 'rounded-b-none border-b-neutral-100'
          )}
        />
        <ChevronDown
          size={18}
          className={cn(
            'absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none transition-transform',
            open && 'rotate-180'
          )}
        />
      </div>

      {open && (
        <ul
          role="listbox"
          className="absolute z-20 w-full max-w-xl max-h-52 overflow-y-auto bg-white border border-t-0 border-neutral-200 rounded-b-lg shadow-card-hover"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-neutral-500">{t.presence.noGroupFound}</li>
          ) : (
            filtered.map((s) => (
              <li key={s.id} role="option" aria-selected={s.id === selectedId}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(s)}
                  className={cn(
                    'w-full text-left px-3 py-2 text-sm hover:bg-primary-50',
                    s.id === selectedId && 'bg-primary-50 text-primary-700 font-medium'
                  )}
                >
                  {optionLabel(s)}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
