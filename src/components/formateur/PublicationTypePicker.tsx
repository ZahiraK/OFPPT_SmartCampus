import { ClipboardList, FileText, Megaphone } from 'lucide-react';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { CoursResourceType } from '@/types';

const TYPES: {
  id: CoursResourceType;
  label: string;
  icon: typeof FileText;
  activeClass: string;
  idleClass: string;
}[] = [
  {
    id: 'cours',
    label: t.formateur.publishCours,
    icon: FileText,
    activeClass: 'bg-primary-400 text-white border-primary-400 shadow-sm',
    idleClass: 'bg-white text-neutral-800 border-neutral-200 hover:border-primary-200',
  },
  {
    id: 'tp',
    label: t.formateur.publishTp,
    icon: ClipboardList,
    activeClass: 'bg-primary-400 text-white border-primary-400 shadow-sm',
    idleClass: 'bg-white text-neutral-800 border-neutral-200 hover:border-primary-200',
  },
  {
    id: 'announcement',
    label: t.formateur.publishAnnouncement,
    icon: Megaphone,
    activeClass: 'bg-amber-400 text-white border-amber-400 shadow-sm',
    idleClass: 'bg-white text-neutral-800 border-neutral-200 hover:border-amber-200',
  },
];

interface PublicationTypePickerProps {
  value: CoursResourceType;
  onChange: (type: CoursResourceType) => void;
}

export function PublicationTypePicker({ value, onChange }: PublicationTypePickerProps) {
  return (
    <section>
      <h2 className="text-sm font-semibold text-neutral-700 mb-3">
        {t.formateur.publicationTypes}
      </h2>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t.formateur.publicationTypes}>
        {TYPES.map(({ id, label, icon: Icon, activeClass, idleClass }) => (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border transition-colors',
              value === id ? activeClass : idleClass
            )}
          >
            <Icon size={18} strokeWidth={2} />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
