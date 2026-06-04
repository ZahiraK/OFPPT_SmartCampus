import { useRef, useState } from 'react';
import { Download, Upload, X, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { downloadEdtExcelTemplate } from '@/lib/edtExcel';
import { cn } from '@/lib/utils';

export type EdtImportMode = 'merge' | 'replace';

interface EdtImportDialogProps {
  weekLabel: string;
  importing: boolean;
  issues: string[];
  importMode: EdtImportMode;
  onImportModeChange: (mode: EdtImportMode) => void;
  onClose: () => void;
  onFile: (file: File) => void;
}

export function EdtImportDialog({
  weekLabel,
  importing,
  issues,
  importMode,
  onImportModeChange,
  onClose,
  onFile,
}: EdtImportDialogProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edt-import-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="edt-import-title" className="font-bold text-neutral-800">
              Importer un emploi du temps
            </h2>
            <p className="text-sm text-neutral-500 mt-0.5">
              Semaine {weekLabel} · format grille (une feuille par classe)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-neutral-400 hover:text-neutral-700"
            aria-label="Fermer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="rounded-lg border border-neutral-200 p-3 space-y-2 text-sm">
          <p className="font-medium text-neutral-800">Mode d&apos;import</p>
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="radio"
              name="import-mode"
              checked={importMode === 'merge'}
              onChange={() => onImportModeChange('merge')}
              className="mt-1"
            />
            <span>
              <strong>Fusionner</strong> (recommandé) — met à jour uniquement les classes présentes
              dans le fichier
            </span>
          </label>
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="radio"
              name="import-mode"
              checked={importMode === 'replace'}
              onChange={() => onImportModeChange('replace')}
              className="mt-1"
            />
            <span>
              <strong>Remplacer la semaine</strong> — supprime tous les EDT de la semaine puis
              importe le fichier
            </span>
          </label>
        </div>

        <div
          className={cn(
            'rounded-lg border-2 border-dashed p-8 text-center',
            dragOver ? 'border-primary bg-primary-50' : 'border-neutral-200'
          )}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files[0];
            if (f) onFile(f);
          }}
        >
          <Upload className="mx-auto text-neutral-400 mb-2" size={28} />
          <Button disabled={importing} onClick={() => fileRef.current?.click()}>
            {importing ? 'Import en cours…' : 'Choisir un fichier Excel'}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
              e.target.value = '';
            }}
          />
        </div>

        <Button variant="secondary" className="w-full" onClick={() => downloadEdtExcelTemplate()}>
          <Download size={16} className="mr-2" />
          Télécharger le modèle (toutes les classes)
        </Button>
        <p className="text-[11px] text-neutral-500 text-center">
          Après avoir ajouté une classe, retéléchargez le modèle pour obtenir son onglet Excel.
        </p>

        {issues.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs max-h-32 overflow-y-auto">
            <p className="font-semibold text-amber-900 flex items-center gap-1 mb-1">
              <AlertTriangle size={14} />
              {issues.length} alerte(s)
            </p>
            <ul className="list-disc list-inside text-amber-900 space-y-0.5">
              {issues.map((msg, i) => (
                <li key={`${i}-${msg.slice(0, 24)}`}>{msg}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
