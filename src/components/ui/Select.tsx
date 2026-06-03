import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}

export function Select({
  value,
  onChange,
  options,
  placeholder = 'Sélectionner',
  disabled = false,
  className,
  'aria-label': ariaLabel,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative min-w-[140px]', className)}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => !disabled && setOpen((o) => !o)}
        className={cn(
          'flex w-full items-center justify-between gap-2 h-10 px-3.5 text-sm font-medium text-left',
          'bg-white border rounded-lg transition-all',
          'border-neutral-200 text-neutral-800',
          'hover:border-primary-300 hover:bg-primary-50/30',
          'focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400',
          open && 'border-primary-400 ring-2 ring-primary-100 bg-primary-50/40',
          disabled && 'opacity-50 cursor-not-allowed hover:border-neutral-200 hover:bg-white'
        )}
      >
        <span className={cn('truncate', !selected && 'text-neutral-400 font-normal')}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          size={18}
          className={cn(
            'shrink-0 text-neutral-400 transition-transform duration-200',
            open && 'rotate-180 text-primary-500'
          )}
        />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className={cn(
            'absolute z-50 left-0 right-0 mt-1.5 py-1.5',
            'bg-white border border-neutral-200/90 rounded-xl',
            'shadow-card-hover max-h-56 overflow-y-auto',
            'animate-[select-drop_0.15s_ease-out]'
          )}
        >
          {options.length === 0 ? (
            <li className="px-3 py-2 text-sm text-neutral-400">Aucune option</li>
          ) : (
            options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <li key={opt.value} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => {
                      if (opt.disabled) return;
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm text-left transition-colors',
                      isSelected
                        ? 'bg-primary-50 text-primary-700 font-semibold'
                        : 'text-neutral-700 hover:bg-neutral-50',
                      opt.disabled && 'opacity-40 cursor-not-allowed'
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check size={16} className="shrink-0 text-primary-500" />}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
