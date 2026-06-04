import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { GradesContextCard } from '@/components/formateur/grades/GradesContextCard';
import { GradesExcelWorkflow } from '@/components/formateur/grades/GradesExcelWorkflow';
import { GradesNotesList } from '@/components/formateur/grades/GradesNotesList';
import { useAuth } from '@/hooks/useAuth';
import { useFormateurNotesData } from '@/hooks/useFormateurNotesData';
import { academicYearForFormation } from '@/lib/academicYear';
import { anneeForCatalogModule } from '@/lib/moduleYear';
import {
  exportEtatExcel,
  mergeImportIntoRows,
  parseGradesFile,
  type GradeRowState,
  type ImportGradesResult,
} from '@/lib/excelGrades';
import { finiteOrNull, formatCcDisplay } from '@/lib/grades';
import {
  buildModuleGradeFromRow,
  hasGradeInput,
  normalizeModuleGrade,
  rowHasInput,
} from '@/lib/moduleGrades';
import {
  buildGradeId,
  getModuleGradesForClass,
  saveModuleGrades,
} from '@/lib/moduleGradesService';
import {
  parseFormateurNotesSearchParams,
  type NotesEditFocusField,
} from '@/lib/formateurNotesNavigation';
import { reclamationTargetLabel } from '@/lib/gradeReclamation';
import type { ModuleGrade, ReclamationTarget } from '@/types';
import { cn } from '@/lib/utils';

type PageTab = 'excel' | 'liste';

const pageTabClass = (active: boolean) =>
  cn(
    'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
    active
      ? 'bg-primary-400 text-white shadow-sm'
      : 'bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-50'
  );

const emptyRow = (): GradeRowState => ({
  cc1: '',
  cc2: '',
  cc3: '',
  efm: '',
  cc1Absent: false,
  cc2Absent: false,
  cc3Absent: false,
  efmAbsent: false,
});

function gradeToRow(g?: ModuleGrade): GradeRowState {
  if (!g) return emptyRow();
  const grade = normalizeModuleGrade(g);
  return {
    cc1: formatCcDisplay(finiteOrNull(grade.cc1), grade.cc1Absent),
    cc2: formatCcDisplay(finiteOrNull(grade.cc2), grade.cc2Absent),
    cc3: formatCcDisplay(finiteOrNull(grade.cc3), grade.cc3Absent),
    efm: grade.efmAbsent
      ? 'Absent'
      : finiteOrNull(grade.efm) !== null
        ? String(grade.efm)
        : '',
    cc1Absent: !!grade.cc1Absent,
    cc2Absent: !!grade.cc2Absent,
    cc3Absent: !!grade.cc3Absent,
    efmAbsent: !!grade.efmAbsent,
  };
}

export function NotesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    groupes,
    modulesForYear,
    filters,
    selectedModule,
    stagiaires,
    loading,
    setGroupeId,
    setModuleCode,
    setAnneeFormation,
    applyNotesContext,
  } = useFormateurNotesData(user?.poleId);

  const [rows, setRows] = useState<Record<string, GradeRowState>>({});
  const [published, setPublished] = useState<Record<string, boolean>>({});
  const [importing, setImporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [tab, setTab] = useState<PageTab>('excel');
  const [highlightStagiaireId, setHighlightStagiaireId] = useState<string | null>(null);
  const [highlightField, setHighlightField] = useState<NotesEditFocusField | undefined>();
  const [reclamationBanner, setReclamationBanner] = useState<string | null>(null);
  const deepLinkAppliedRef = useRef(false);

  const resolvedAnneeFormation = useCallback((): 1 | 2 => {
    return (anneeForCatalogModule(selectedModule!) ?? filters.anneeFormation) as 1 | 2;
  }, [selectedModule, filters.anneeFormation]);

  const loadGrid = useCallback(() => {
    if (!filters.groupeId || !selectedModule) {
      setRows({});
      setPublished({});
      return;
    }
    const anneeFormation = resolvedAnneeFormation();
    const existing = getModuleGradesForClass(
      filters.groupeId,
      filters.moduleCode,
      anneeFormation
    );
    const rowMap: Record<string, GradeRowState> = {};
    const pubMap: Record<string, boolean> = {};
    let hasSavedNotes = false;
    for (const s of stagiaires) {
      const g = existing.find((x) => x.stagiaireId === s.id);
      rowMap[s.id] = gradeToRow(g);
      pubMap[s.id] = g?.published ?? false;
      if (g && hasGradeInput(normalizeModuleGrade(g))) {
        hasSavedNotes = true;
      }
    }
    setRows(rowMap);
    setPublished(pubMap);
    if (hasSavedNotes) setTab('liste');
  }, [
    filters.groupeId,
    filters.moduleCode,
    stagiaires,
    selectedModule,
    resolvedAnneeFormation,
  ]);

  useEffect(() => {
    loadGrid();
    const handler = () => loadGrid();
    window.addEventListener('cmc-grades-updated', handler);
    return () => window.removeEventListener('cmc-grades-updated', handler);
  }, [loadGrid]);

  useEffect(() => {
    if (deepLinkAppliedRef.current || loading) return;
    const ctx = parseFormateurNotesSearchParams(searchParams);
    if (!ctx) return;

    if (ctx.groupeId && groupes.length > 0 && !groupes.some((g) => g.id === ctx.groupeId)) {
      return;
    }

    deepLinkAppliedRef.current = true;
    applyNotesContext({
      groupeId: ctx.groupeId,
      moduleCode: ctx.moduleCode,
      anneeFormation: ctx.anneeFormation,
    });
    if (ctx.edit) setEditMode(true);
    if (ctx.stagiaireId) {
      setHighlightStagiaireId(ctx.stagiaireId);
      setHighlightField(ctx.field);
    }
    setTab('liste');
    setSearchParams({}, { replace: true });
  }, [
    loading,
    groupes,
    searchParams,
    applyNotesContext,
    setSearchParams,
  ]);

  useEffect(() => {
    if (!highlightStagiaireId || stagiaires.length === 0) return;
    const s = stagiaires.find((x) => x.id === highlightStagiaireId);
    if (!s) return;
    const fieldPart = highlightField
      ? ` — ${reclamationTargetLabel(highlightField as ReclamationTarget)}`
      : '';
    setReclamationBanner(
      `Réclamation : corrigez la ligne de ${s.name}${fieldPart}, puis enregistrez ou publiez.`
    );
  }, [highlightStagiaireId, highlightField, stagiaires]);

  const buildGrades = (
    publish: boolean,
    rowMap: Record<string, GradeRowState> = rows
  ): ModuleGrade[] => {
    if (!selectedModule || !filters.groupeId) return [];
    const anneeFormation = resolvedAnneeFormation();
    const academicYear = academicYearForFormation(anneeFormation);

    return stagiaires
      .filter((s) => rowHasInput(rowMap[s.id] ?? emptyRow()))
      .map((s) => {
      const row = rowMap[s.id] ?? emptyRow();
      const isPublished = publish ? true : (published[s.id] ?? false);
      return buildModuleGradeFromRow(
        {
          id: buildGradeId(s.id, selectedModule.code, anneeFormation),
          cef: s.cef,
          stagiaireId: s.id,
          moduleId: selectedModule.id,
          moduleCode: selectedModule.code,
          moduleName: selectedModule.name,
          anneeFormation,
          academicYear,
          groupeId: filters.groupeId,
          poleId: s.poleId,
          published: isPublished,
          formateurId: user?.uid ?? 'form-001',
          updatedAt: new Date(),
        },
        row
      );
    });
  };

  const syncPublishedFromRows = (
    rowMap: Record<string, GradeRowState>,
    publishMatched?: string[]
  ) => {
    setPublished((prev) => {
      const next = { ...prev };
      if (publishMatched) {
        for (const id of publishMatched) {
          if (rowHasInput(rowMap[id] ?? emptyRow())) next[id] = true;
        }
        return next;
      }
      for (const s of stagiaires) {
        if (rowHasInput(rowMap[s.id] ?? emptyRow())) next[s.id] = true;
      }
      return next;
    });
  };

  const persistGrades = async (
    publish: boolean,
    rowMap: Record<string, GradeRowState>
  ) => {
    setSaving(true);
    try {
      await saveModuleGrades(buildGrades(publish, rowMap));
      loadGrid();
    } finally {
      setSaving(false);
    }
  };

  const onDraft = async (rowMap = rows) => {
    if (stagiaires.length === 0) return;
    try {
      await persistGrades(false, rowMap);
      toast.success('Brouillon enregistré');
    } catch {
      toast.error('Erreur lors de la sauvegarde');
    }
  };

  const onPublish = async (rowMap = rows) => {
    if (stagiaires.length === 0) return;
    try {
      syncPublishedFromRows(rowMap);
      await persistGrades(true, rowMap);
      toast.success('Notes publiées pour les stagiaires');
    } catch {
      toast.error('Erreur lors de la publication');
    }
  };

  const reportImportResult = (result: ImportGradesResult, publishedNow: boolean) => {
    const {
      matchedCount,
      fileRowCount,
      stagiaireIdsWithoutRow,
      positionMatchedCount,
      nameMatchedCount,
      cefMatchedCount,
    } = result;
    if (fileRowCount === 0) {
      toast.error('Aucune note dans le fichier (colonnes CC1, CC2, CC3, EFM).');
      return false;
    }
    if (matchedCount === 0) {
      toast.error(
        'Aucune ligne reliée au groupe. Vérifiez le groupe et l’ordre des lignes dans le fichier.'
      );
      return false;
    }

    const msg = publishedNow
      ? `${matchedCount} stagiaire(s) importé(s) et publié(s)`
      : `${matchedCount} stagiaire(s) importé(s) en brouillon`;
    toast.success(msg);

    if (cefMatchedCount > 0) {
      toast.message(`${cefMatchedCount} ligne(s) reliée(s) par CEF.`);
    }
    if (nameMatchedCount > 0) {
      toast.message(`${nameMatchedCount} ligne(s) reliée(s) par nom & prénom.`);
    }
    if (positionMatchedCount > 0) {
      toast.message('Lignes reliées par ordre (fichier ↔ liste du groupe).');
    }
    if (stagiaireIdsWithoutRow.length > 0) {
      toast.message(
        `${stagiaireIdsWithoutRow.length} stagiaire(s) du groupe sans ligne dans le fichier`
      );
    }
    if (fileRowCount > matchedCount) {
      toast.message(
        `${fileRowCount - matchedCount} ligne(s) en trop dans le fichier (groupe plus petit)`
      );
    }
    return true;
  };

  const onImportFile = async (file: File, action: 'draft' | 'publish') => {
    if (stagiaires.length === 0) return;
    setImporting(true);
    try {
      const { rows: imported } = await parseGradesFile(file);
      const { rows: nextRows, result } = mergeImportIntoRows(stagiaires, imported, rows);
      setRows(nextRows);

      const ok = reportImportResult(result, action === 'publish');
      if (!ok) return;

      if (action === 'publish') {
        syncPublishedFromRows(nextRows, result.matchedStagiaireIds);
      } else {
        setPublished((prev) => {
          const next = { ...prev };
          for (const id of result.matchedStagiaireIds) next[id] = false;
          return next;
        });
      }

      await persistGrades(action === 'publish', nextRows);
      setTab('liste');
    } catch {
      toast.error('Fichier Excel illisible ou colonnes manquantes');
    } finally {
      setImporting(false);
    }
  };

  const onExportEtat = () => {
    exportEtatExcel(buildGrades(false), stagiaires);
    toast.success('Fichier de notes exporté');
  };

  const updateCell = (stagiaireId: string, field: keyof GradeRowState, value: string) => {
    setRows((prev) => ({
      ...prev,
      [stagiaireId]: { ...prev[stagiaireId], [field]: value },
    }));
  };

  const canWork = stagiaires.length > 0 && !!selectedModule && !!filters.groupeId;

  if (loading && groupes.length === 0) {
    return (
      <div className="flex justify-center items-center min-h-[50vh] w-full">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full min-h-[calc(100dvh-7rem)]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between shrink-0 mb-4">
        <h1 className="text-xl font-bold text-neutral-800">Notes</h1>
        {canWork && (
          <div className="flex gap-2" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'excel'}
              className={pageTabClass(tab === 'excel')}
              onClick={() => setTab('excel')}
            >
              Import des notes
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'liste'}
              className={pageTabClass(tab === 'liste')}
              onClick={() => setTab('liste')}
            >
              Liste des notes
            </button>
          </div>
        )}
      </div>

      {reclamationBanner && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-warning/10 border border-warning/30 text-sm text-neutral-700 flex flex-wrap items-center justify-between gap-2">
          <span>{reclamationBanner}</span>
          <button
            type="button"
            className="text-xs text-neutral-500 hover:text-neutral-700"
            onClick={() => setReclamationBanner(null)}
          >
            Masquer
          </button>
        </div>
      )}

      <GradesContextCard
        groupes={groupes}
        modules={modulesForYear}
        groupeId={filters.groupeId}
        moduleCode={filters.moduleCode}
        anneeFormation={filters.anneeFormation}
        selectedModuleName={selectedModule?.name}
        stagiaireCount={stagiaires.length}
        loading={loading}
        onGroupeChange={setGroupeId}
        onModuleChange={setModuleCode}
        onAnneeChange={setAnneeFormation}
      />

      {stagiaires.length === 0 && !loading ? (
        <Card className="flex-1 flex items-center justify-center">
          <p className="text-sm text-neutral-500 p-8 text-center">
            Aucun stagiaire dans ce groupe. En démo : « Groupe Digital 1 ».
          </p>
        </Card>
      ) : canWork ? (
        <div className="flex flex-col flex-1 min-h-0">
          {tab === 'excel' ? (
            <GradesExcelWorkflow importing={importing} onImportFile={onImportFile} />
          ) : (
            <GradesNotesList
              stagiaires={stagiaires}
              rows={rows}
              published={published}
              editMode={editMode}
              saving={saving}
              highlightStagiaireId={highlightStagiaireId}
              highlightField={highlightField}
              onHighlightDone={() => {
                setHighlightStagiaireId(null);
                setHighlightField(undefined);
              }}
              onToggleEdit={() => setEditMode((v) => !v)}
              onUpdateCell={updateCell}
              onDraft={() => void onDraft()}
              onPublish={() => void onPublish()}
              onExportEtat={onExportEtat}
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
