import { useEffect, useRef } from 'react';
import { Download, Pencil, Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { GradeRowState } from '@/lib/excelGrades';
import { formatCcDisplay, parseOptionalNumber } from '@/lib/grades';
import {
  buildModuleGradeFromRow,
  getMoyennesDisplay,
  rowHasInput,
} from '@/lib/moduleGrades';
import type { NotesEditFocusField } from '@/lib/formateurNotesNavigation';
import { cn } from '@/lib/utils';
import type { StagiaireRef } from '@/types';

function displayCell(row: GradeRowState, field: 'cc1' | 'cc2' | 'cc3' | 'efm'): string {
  const absent =
    field === 'cc1'
      ? row.cc1Absent
      : field === 'cc2'
        ? row.cc2Absent
        : field === 'cc3'
          ? row.cc3Absent
          : row.efmAbsent;
  if (absent) return 'Absent';
  return formatCcDisplay(parseOptionalNumber(row[field]));
}

function previewFromRow(row: GradeRowState) {
  return getMoyennesDisplay(
    buildModuleGradeFromRow(
      {
        id: '_preview',
        cef: '',
        stagiaireId: '',
        moduleId: '',
        moduleCode: '',
        moduleName: '',
        anneeFormation: 2,
        academicYear: '',
        groupeId: '',
        poleId: '',
        published: false,
        formateurId: '',
        updatedAt: new Date(),
      },
      row
    )
  );
}

interface GradesNotesListProps {
  stagiaires: StagiaireRef[];
  rows: Record<string, GradeRowState>;
  published: Record<string, boolean>;
  editMode: boolean;
  saving?: boolean;
  highlightStagiaireId?: string | null;
  highlightField?: NotesEditFocusField;
  onHighlightDone?: () => void;
  onToggleEdit: () => void;
  onUpdateCell: (stagiaireId: string, field: keyof GradeRowState, value: string) => void;
  onDraft: () => void;
  onPublish: () => void;
  onExportEtat: () => void;
}

export function GradesNotesList({
  stagiaires,
  rows,
  published,
  editMode,
  saving,
  highlightStagiaireId,
  highlightField,
  onHighlightDone,
  onToggleEdit,
  onUpdateCell,
  onDraft,
  onPublish,
  onExportEtat,
}: GradesNotesListProps) {
  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!highlightStagiaireId) return;
    const row = rowRefs.current.get(highlightStagiaireId);
    if (!row) return;

    const timer = window.setTimeout(() => {
      row.scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (editMode && highlightField) {
        const input = row.querySelector<HTMLInputElement>(
          `[data-grade-field="${highlightField}"]`
        );
        input?.focus({ preventScroll: true });
      }
    }, 150);

    return () => window.clearTimeout(timer);
  }, [highlightStagiaireId, highlightField, editMode, stagiaires, rows]);

  let pubCount = 0;
  let draftCount = 0;
  let emptyCount = 0;

  for (const s of stagiaires) {
    const row = rows[s.id];
    if (!row || !rowHasInput(row)) {
      emptyCount++;
      continue;
    }
    if (published[s.id]) pubCount++;
    else draftCount++;
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-white shadow-card rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-neutral-100 shrink-0">
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-md bg-success/10 text-success font-medium">
            {pubCount} publié{pubCount !== 1 ? 's' : ''}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-warning/10 text-warning font-medium">
            {draftCount} brouillon{draftCount !== 1 ? 's' : ''}
          </span>
          {emptyCount > 0 && (
            <span className="px-2.5 py-1 rounded-md bg-neutral-100 text-neutral-500">
              {emptyCount} sans note
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={onExportEtat}>
            <Download size={15} className="mr-1" />
            Exporter
          </Button>
          <Button variant="ghost" size="sm" onClick={onToggleEdit}>
            <Pencil size={15} className="mr-1" />
            {editMode ? 'Vue lecture' : 'Corriger à la main'}
          </Button>
        </div>
      </div>

      <div ref={scrollContainerRef} className="flex-1 min-h-0 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-neutral-50 border-b border-neutral-200">
            <tr className="text-xs text-neutral-500 uppercase tracking-wide">
              <th className="text-left font-medium p-3 pl-5 min-w-[200px]">Stagiaire</th>
              <th className="text-center font-medium p-3 w-[5rem]">CC1</th>
              <th className="text-center font-medium p-3 w-[5rem]">CC2</th>
              <th className="text-center font-medium p-3 w-[5rem]">CC3</th>
              <th className="text-center font-medium p-3 w-[5rem]">EFM</th>
              <th className="text-center font-medium p-3 w-[4.5rem]">Moy. CC</th>
              <th className="text-center font-medium p-3 w-[4.5rem]">Moy. mod.</th>
              <th className="text-left font-medium p-3 pr-5 min-w-[7rem]">Statut</th>
            </tr>
          </thead>
          <tbody>
            {stagiaires.map((s) => {
              const row = rows[s.id] ?? {
                cc1: '',
                cc2: '',
                cc3: '',
                efm: '',
                cc1Absent: false,
                cc2Absent: false,
                cc3Absent: false,
                efmAbsent: false,
              };
              const display = previewFromRow(row);
              const isPub = published[s.id];
              const filled = rowHasInput(row);
              const isHighlighted = highlightStagiaireId === s.id;

              return (
                <tr
                  key={s.id}
                  ref={(el) => {
                    if (el) rowRefs.current.set(s.id, el);
                    else rowRefs.current.delete(s.id);
                  }}
                  className={cn(
                    'border-b border-neutral-50 hover:bg-neutral-50/50 transition-colors',
                    isHighlighted && 'bg-warning/10 ring-2 ring-warning/50 ring-inset'
                  )}
                >
                  <td className="p-3 pl-5">
                    <p className="font-medium text-neutral-800">{s.name}</p>
                    <p className="text-xs text-neutral-400 font-mono">{s.cef}</p>
                  </td>
                  {editMode ? (
                    <>
                      {(['cc1', 'cc2', 'cc3', 'efm'] as const).map((field) => (
                        <td key={field} className="p-2 text-center">
                          <input
                            type="text"
                            data-grade-field={field}
                            value={row[field]}
                            onChange={(e) => {
                              onUpdateCell(s.id, field, e.target.value);
                              if (isHighlighted) onHighlightDone?.();
                            }}
                            placeholder={field === 'efm' ? 'EFM' : 'CC'}
                            className={cn(
                              'w-full max-w-[4.5rem] h-9 px-1 border rounded-md text-center text-sm mx-auto',
                              isHighlighted && highlightField === field
                                ? 'border-warning ring-2 ring-warning/40 bg-white'
                                : 'border-neutral-200'
                            )}
                          />
                        </td>
                      ))}
                    </>
                  ) : (
                    <>
                      <td className="p-3 text-center text-neutral-700">{displayCell(row, 'cc1')}</td>
                      <td className="p-3 text-center text-neutral-700">{displayCell(row, 'cc2')}</td>
                      <td className="p-3 text-center text-neutral-700">{displayCell(row, 'cc3')}</td>
                      <td className="p-3 text-center text-neutral-700">{displayCell(row, 'efm')}</td>
                    </>
                  )}
                  <td className="p-3 text-center text-neutral-600">{display.moyenneControles}</td>
                  <td className="p-3 text-center font-semibold text-primary-600">
                    {display.moyenneModule}
                  </td>
                  <td className="p-3 pr-5">
                    {!filled ? (
                      <span className="text-xs text-neutral-400">—</span>
                    ) : (
                      <div className="flex flex-col gap-1 items-start">
                        <Badge variant={display.status === 'complet' ? 'success' : 'warning'}>
                          {display.status === 'complet' ? 'Complet' : 'En cours'}
                        </Badge>
                        {display.moyenneModuleNum !== null && (
                          <span
                            className={`text-xs font-medium ${display.validated ? 'text-success' : 'text-danger'}`}
                          >
                            {display.validated ? 'Validé ≥10' : 'Non validé'}
                          </span>
                        )}
                        <Badge variant={isPub ? 'success' : 'warning'} className="text-[10px]">
                          {isPub ? 'Publié' : 'Brouillon'}
                        </Badge>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2 px-5 py-4 border-t border-neutral-100 bg-neutral-50/60 shrink-0">
        <Button
          variant="secondary"
          disabled={saving}
          onClick={onDraft}
          title="Enregistrer sans rendre visible aux stagiaires"
        >
          <Save size={16} className="mr-1" />
          Enregistrer (brouillon)
        </Button>
        <Button
          disabled={saving}
          onClick={onPublish}
          title="Rendre les notes visibles dans l’app stagiaire"
        >
          Publier pour les stagiaires
        </Button>
      </div>
    </div>
  );
}
