import { useRef, useState } from 'react';

import { ChevronDown, FileSpreadsheet, Upload } from 'lucide-react';

import { Button } from '@/components/ui/Button';

import { cn } from '@/lib/utils';



interface GradesNotesImportPanelProps {

  disabled?: boolean;

  importing?: boolean;

  onImportFile: (file: File, action: 'draft' | 'publish') => void;

}



export function GradesExcelWorkflow({

  disabled,

  importing,

  onImportFile,

}: GradesNotesImportPanelProps) {

  const fileRef = useRef<HTMLInputElement>(null);

  const [dragOver, setDragOver] = useState(false);

  const [publishOnImport, setPublishOnImport] = useState(true);



  const openPicker = () => fileRef.current?.click();



  const handleFiles = (files: FileList | null) => {

    const file = files?.[0];

    if (!file) return;

    const ext = file.name.toLowerCase();

    if (!ext.endsWith('.xlsx') && !ext.endsWith('.xls') && !ext.endsWith('.csv')) return;

    onImportFile(file, publishOnImport ? 'publish' : 'draft');

  };



  return (

    <div className="flex flex-col flex-1 min-h-0 bg-white shadow-card rounded-xl overflow-hidden">

      <div className="p-5 border-b border-neutral-100">

        <p className="text-sm text-neutral-600">
          Importez l’export Excel OFPPT avec les colonnes :{' '}
          <strong>Cef</strong>, <strong>Nom &amp; Prénom</strong>, <strong>Cin</strong>,{' '}
          <strong>Note CC1/20</strong> à <strong>Note EFM /40</strong> (les colonnes{' '}
          <em>Moyenne Contrôles</em> et <em>Moyenne Module</em> sont ignorées à l’import).
        </p>

        <details className="mt-3 group">

          <summary className="flex items-center gap-1 text-xs text-neutral-500 cursor-pointer list-none [&::-webkit-details-marker]:hidden">

            <ChevronDown

              size={14}

              className="transition-transform group-open:rotate-180"

            />

            Brouillon, publication, absences

          </summary>

          <ul className="mt-2 text-xs text-neutral-500 space-y-1 pl-5 list-disc">

            <li>

              <strong className="text-neutral-700">Brouillon</strong> : enregistré, invisible pour

              les stagiaires.

            </li>

            <li>

              <strong className="text-neutral-700">Publier</strong> : visible dans l’app stagiaire.

            </li>

            <li>

              « Absent » = 0 ; avec justificatif, corriger la note à la main dans la liste.

            </li>

          </ul>

        </details>

      </div>



      <div

        role="button"

        tabIndex={disabled ? -1 : 0}

        aria-disabled={disabled}

        className={cn(

          'flex-1 flex flex-col items-center justify-center min-h-[min(50vh,420px)] mx-5 my-5 rounded-xl border-2 border-dashed transition-colors cursor-pointer',

          dragOver ? 'border-primary-400 bg-primary-50' : 'border-neutral-200 hover:border-primary-300 hover:bg-neutral-50/80',

          (disabled || importing) && 'opacity-50 pointer-events-none cursor-not-allowed'

        )}

        onClick={() => !disabled && !importing && openPicker()}

        onKeyDown={(e) => {

          if (e.key === 'Enter' || e.key === ' ') {

            e.preventDefault();

            openPicker();

          }

        }}

        onDragOver={(e) => {

          e.preventDefault();

          setDragOver(true);

        }}

        onDragLeave={() => setDragOver(false)}

        onDrop={(e) => {

          e.preventDefault();

          setDragOver(false);

          if (disabled) return;

          handleFiles(e.dataTransfer.files);

        }}

      >

        <FileSpreadsheet className="text-primary-400 mb-4" size={48} strokeWidth={1.25} />

        <p className="text-base font-medium text-neutral-800">

          {importing ? 'Import en cours…' : 'Déposer votre fichier Excel ici'}

        </p>

        <p className="text-sm text-neutral-500 mt-2">.xlsx · .xls · glisser-déposer ou parcourir</p>

      </div>



      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-t border-neutral-100 bg-neutral-50/60">

        <label className="flex items-center gap-2 text-sm text-neutral-600 cursor-pointer select-none">

          <input

            type="checkbox"

            checked={publishOnImport}

            onChange={(e) => setPublishOnImport(e.target.checked)}

            disabled={disabled}

            className="rounded border-neutral-300 text-primary-400 focus:ring-primary-400"

          />

          Publier tout de suite (sinon brouillon)

        </label>

        <Button disabled={disabled || importing} onClick={openPicker}>

          <Upload size={16} className="mr-1.5" />

          Importer un fichier Excel

        </Button>

      </div>



      <input

        ref={fileRef}

        type="file"

        accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

        className="hidden"

        onChange={(e) => {

          handleFiles(e.target.files);

          e.target.value = '';

        }}

      />

    </div>

  );

}


