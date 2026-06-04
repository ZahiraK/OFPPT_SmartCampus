import { X } from 'lucide-react';
import { EdtAddGroupeForm } from './EdtAddGroupeForm';

interface EdtAddGroupeDialogProps {
  onClose: () => void;
  onAdded: (groupeId: string) => void;
}

export function EdtAddGroupeDialog({ onClose, onAdded }: EdtAddGroupeDialogProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-sm p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end mb-1">
          <button type="button" onClick={onClose} className="p-1 text-neutral-400" aria-label="Fermer">
            <X size={18} />
          </button>
        </div>
        <EdtAddGroupeForm
          onAdded={(id) => {
            onAdded(id);
            onClose();
          }}
          onClose={onClose}
        />
      </div>
    </div>
  );
}
