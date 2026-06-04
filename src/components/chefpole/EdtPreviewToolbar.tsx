import { useState } from 'react';
import { FileSpreadsheet, MoreVertical, Plus, Printer, Send, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface EdtPreviewToolbarProps {
  className: string;
  classCode?: string;
  isPublished: boolean;
  onPublish: () => void;
  onUnpublish: () => void;
  onAddSession: () => void;
  onImport: () => void;
  onExportExcel?: () => void;
  onPrint?: () => void;
  menuItems?: { label: string; onClick: () => void; danger?: boolean; disabled?: boolean }[];
}

export function EdtPreviewToolbar({
  className,
  classCode,
  isPublished,
  onPublish,
  onUnpublish,
  onAddSession,
  onImport,
  onExportExcel,
  onPrint,
  menuItems = [],
}: EdtPreviewToolbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex items-center justify-between gap-3 w-full min-h-8">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <span className="font-semibold text-neutral-800 truncate text-sm">{className}</span>
        {classCode && (
          <span className="text-[10px] text-neutral-400 font-mono hidden sm:inline shrink-0">
            {classCode}
          </span>
        )}
        <Badge variant={isPublished ? 'success' : 'warning'} className="shrink-0">
          {isPublished ? 'Publié' : 'Brouillon'}
        </Badge>
      </div>

      <div className="flex items-center justify-end gap-2 shrink-0 flex-nowrap">
        {isPublished ? (
          <Button size="sm" variant="secondary" className="whitespace-nowrap" onClick={onUnpublish}>
            Dépublier
          </Button>
        ) : (
          <Button size="sm" className="whitespace-nowrap" onClick={onPublish}>
            <Send size={14} className="mr-1 shrink-0" />
            Publier
          </Button>
        )}
        <Button size="sm" variant="secondary" className="whitespace-nowrap" onClick={onImport}>
          <Upload size={14} className="mr-1 shrink-0" />
          Importer
        </Button>
        <Button size="sm" className="whitespace-nowrap" onClick={onAddSession}>
          <Plus size={14} className="mr-1 shrink-0" />
          Séance
        </Button>
        {onExportExcel && (
          <Button size="sm" variant="secondary" className="whitespace-nowrap" onClick={onExportExcel}>
            <FileSpreadsheet size={14} className="mr-1 shrink-0" />
            Export
          </Button>
        )}
        {onPrint && (
          <Button size="sm" variant="ghost" className="whitespace-nowrap" onClick={onPrint}>
            <Printer size={14} className="mr-1 shrink-0" />
            Imprimer
          </Button>
        )}
        {menuItems.length > 0 && (
          <div className="relative flex items-center">
            <Button
              variant="ghost"
              size="sm"
              className="!px-2 !h-8"
              onClick={() => setMenuOpen((o) => !o)}
            >
              <MoreVertical size={16} />
            </Button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-full mt-1 z-20 bg-white border border-neutral-200 rounded-lg shadow-lg py-1 min-w-[160px]">
                  {menuItems.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      disabled={item.disabled}
                      className={`w-full px-3 py-2 text-left text-sm disabled:opacity-40 ${
                        item.danger ? 'text-danger hover:bg-red-50' : 'hover:bg-neutral-50'
                      }`}
                      onClick={() => {
                        setMenuOpen(false);
                        item.onClick();
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
