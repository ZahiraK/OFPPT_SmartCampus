import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Hand,
  MoreVertical,
  Plus,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PageBackButton } from '@/components/shared/PageBackButton';
import { EdtAddGroupeDialog } from '@/components/chefpole/EdtAddGroupeDialog';
import { EdtEditGroupeDialog } from '@/components/chefpole/EdtEditGroupeDialog';
import { EdtClassSidebar, type FiliereFilter } from '@/components/chefpole/EdtClassSidebar';
import {
  EdtImportDialog,
  type EdtImportMode,
} from '@/components/chefpole/EdtImportDialog';
import { EdtChefSessionModal, type EdtChefSessionMode } from '@/components/chefpole/EdtChefSessionModal';
import { EdtPreviewToolbar } from '@/components/chefpole/EdtPreviewToolbar';
import { EdtWeekStatusBanner } from '@/components/chefpole/EdtWeekStatusBanner';
import { EdtWeekView } from '@/components/edt/EdtWeekView';
import { useAuth } from '@/hooks/useAuth';
import { useEstablishmentId } from '@/hooks/useEstablishmentId';
import {
  getEdtPoleLabel,
  groupesForEdtFiliere,
  isCustomEdtGroupe,
  listEdtGroupes,
  removeCustomEdtGroupe,
  type EdtFiliereCode,
} from '@/lib/edtCatalogScope';
import { getEstablishmentEdtMeta } from '@/lib/edtTimetable';
import { parseEdtCsvFile } from '@/lib/edtCsv';
import { isEdtExcelFile, parseEdtExcelFile } from '@/lib/edtExcel';
import type { ParseEdtImportResult } from '@/lib/edtImportParse';
import {
  clearEdtForGroupe,
  clearEdtWeek,
  getEdtMetaForGroupe,
  getEdtWeekSummary,
  getOrCreateDraftScheduleForGroupe,
  getScheduleForGroupe,
  getSchedulesForWeek,
  importEdtFromCsvRows,
  isEdtSchedulePublished,
  publishEdtForWeek,
  parseWeekInput,
  refreshStoredEdtSchedules,
  unpublishEdtForWeek,
  weekStartIso,
} from '@/lib/edtScheduleService';
import { exportEdtToExcel } from '@/lib/edtExport';
import {
  formatEdtWeekPeriod,
  normalizeEdtBlocks,
  type EdtBlock,
} from '@/lib/edtTimetable';
import { getWeekRange } from '@/lib/utils';
export interface EdtManagementPageProps {
  dashboardPath: string;
  managerActorId?: string;
}

export function EdtManagementPage({
  dashboardPath,
  managerActorId = 'edt-manager',
}: EdtManagementPageProps) {
  const { user } = useAuth();
  const establishmentId = useEstablishmentId();
  const [weekDate, setWeekDate] = useState(() => weekStartIso(new Date()));
  const [importing, setImporting] = useState(false);
  const [importMode, setImportMode] = useState<EdtImportMode>('merge');
  const [previewGroupe, setPreviewGroupe] = useState<string | null>(null);
  const [filiereFilter, setFiliereFilter] = useState<FiliereFilter>('all');
  const [tick, setTick] = useState(0);
  const [groupeTick, setGroupeTick] = useState(0);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [dismissedIssues, setDismissedIssues] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showAddGroupe, setShowAddGroupe] = useState(false);
  const [editGroupeId, setEditGroupeId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [chefSession, setChefSession] = useState<{
    mode: EdtChefSessionMode;
    scheduleId: string;
    block: EdtBlock | null;
  } | null>(null);

  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    refreshStoredEdtSchedules();
  }, []);

  useEffect(() => {
    const onGroupes = () => setGroupeTick((n) => n + 1);
    const onEdt = () => refresh();
    window.addEventListener('cmc-pole-groupes-updated', onGroupes);
    window.addEventListener('cmc-edt-updated', onEdt);
    return () => {
      window.removeEventListener('cmc-pole-groupes-updated', onGroupes);
      window.removeEventListener('cmc-edt-updated', onEdt);
    };
  }, [refresh]);

  const allGroupes = useMemo(() => {
    void groupeTick;
    return listEdtGroupes(establishmentId);
  }, [groupeTick, establishmentId]);

  const weekLabel = useMemo(() => {
    const { label } = getWeekRange(new Date(`${weekDate}T12:00:00`));
    return label;
  }, [weekDate]);

  const isCurrentWeek = weekDate === weekStartIso(new Date());

  const weekSchedules = useMemo(() => {
    void tick;
    return getSchedulesForWeek(weekDate);
  }, [weekDate, tick]);

  const weekSummary = useMemo(
    () => getEdtWeekSummary(weekDate, allGroupes.length),
    [weekDate, allGroupes.length, weekSchedules]
  );

  const publishedGroupeIds = useMemo(
    () => new Set(weekSchedules.filter(isEdtSchedulePublished).map((s) => s.groupeId)),
    [weekSchedules]
  );

  const filteredGroupes = useMemo(() => {
    if (filiereFilter === 'all') return allGroupes;
    return groupesForEdtFiliere(filiereFilter as EdtFiliereCode, establishmentId);
  }, [allGroupes, filiereFilter, establishmentId]);

  const groupeIdsWithEdt = useMemo(
    () => new Set(weekSchedules.filter((s) => s.blocks.length > 0).map((s) => s.groupeId)),
    [weekSchedules]
  );

  const missingGroupes = useMemo(
    () => filteredGroupes.filter((g) => !groupeIdsWithEdt.has(g.groupeId)),
    [filteredGroupes, groupeIdsWithEdt]
  );

  const handlePublish = (opts?: { groupeId?: string; filiereCode?: EdtFiliereCode }) => {
    const n = publishEdtForWeek(weekDate, user?.uid ?? managerActorId, opts);
    if (n === 0) {
      toast.message('Rien à publier.');
      return;
    }
    refresh();
    toast.success(n === 1 ? 'EDT publié' : `${n} EDT publiés`);
  };

  const handleUnpublish = (opts?: { groupeId?: string; filiereCode?: EdtFiliereCode }) => {
    const n = unpublishEdtForWeek(weekDate, user?.uid ?? managerActorId, opts);
    if (n === 0) {
      toast.message('Rien à dépublier.');
      return;
    }
    refresh();
    toast.success(n === 1 ? 'EDT repassé en brouillon' : `${n} EDT dépubliés`);
  };

  const shiftWeek = (deltaDays: number) => {
    const d = new Date(`${weekDate}T12:00:00`);
    d.setDate(d.getDate() + deltaDays);
    setWeekDate(weekStartIso(d));
    setPreviewGroupe(null);
    setParseErrors([]);
    setImportWarnings([]);
    setDismissedIssues(false);
  };

  const goToToday = () => {
    setWeekDate(weekStartIso(new Date()));
    setPreviewGroupe(null);
  };

  const applyImport = (rows: ParseEdtImportResult['rows'], parseErrs: string[], warnings: string[]) => {
    const monday = parseWeekInput(weekDate);
    setWeekDate(monday);
    const result = importEdtFromCsvRows(
      rows,
      new Date(`${monday}T12:00:00`),
      user?.uid ?? managerActorId,
      { merge: importMode === 'merge' }
    );
    const allIssues = [...parseErrs, ...warnings, ...result.warnings];
    setParseErrors(parseErrs);
    setImportWarnings(allIssues);
    setDismissedIssues(false);
    refresh();
    setShowImport(false);

    if (result.groupeCount === 0) {
      toast.error(allIssues[0] ?? parseErrs[0] ?? 'Import impossible');
      return;
    }
    const first = result.schedules[0];
    if (first) setPreviewGroupe(first.groupeId);
    toast.success(
      `${result.groupeCount} classe(s) importée(s)${importMode === 'merge' ? ' (fusion)' : ''}`
    );
  };

  const processFile = async (file: File) => {
    const isCsv = file.name.toLowerCase().endsWith('.csv');
    if (!isEdtExcelFile(file) && !isCsv) {
      toast.error('Fichier Excel (.xlsx) requis');
      return;
    }
    if (importMode === 'replace') {
      const ok = window.confirm(
        'Remplacer toute la semaine supprimera les EDT de toutes les classes pour cette semaine. Continuer ?'
      );
      if (!ok) return;
    }
    setImporting(true);
    try {
      const parsed = isEdtExcelFile(file)
        ? await parseEdtExcelFile(file)
        : parseEdtCsvFile(await file.text());
      if (parsed.errors.length > 0 && parsed.rows.length === 0) {
        setParseErrors(parsed.errors);
        setDismissedIssues(false);
        toast.error(parsed.errors[0]);
        return;
      }
      applyImport(parsed.rows, parsed.errors, []);
    } catch {
      toast.error('Fichier illisible');
    } finally {
      setImporting(false);
    }
  };

  const previewSchedule = useMemo(() => {
    void tick;
    return previewGroupe
      ? getScheduleForGroupe(previewGroupe, weekDate, { includeDrafts: true })
      : undefined;
  }, [previewGroupe, weekDate, tick]);

  const previewBlocks = useMemo(
    () => normalizeEdtBlocks((previewSchedule?.blocks ?? []) as EdtBlock[]),
    [previewSchedule?.blocks]
  );

  const previewGroupeDef = useMemo(
    () => allGroupes.find((g) => g.groupeId === previewGroupe),
    [allGroupes, previewGroupe]
  );

  const withEdt = filteredGroupes.filter((g) => groupeIdsWithEdt.has(g.groupeId));
  const navIndex = withEdt.findIndex((g) => g.groupeId === previewGroupe);

  const importIssues = [...parseErrors, ...importWarnings];
  const showIssuesBanner = importIssues.length > 0 && !dismissedIssues;

  const draftCount = weekSummary.draftCount;
  const publishedCount = weekSummary.publishedCount;

  const filiereDraftCount = useMemo(() => {
    if (filiereFilter === 'all') return 0;
    return weekSchedules.filter(
      (s) => s.filiereCode === filiereFilter && !isEdtSchedulePublished(s) && s.blocks.length > 0
    ).length;
  }, [filiereFilter, weekSchedules]);

  const filierePublishedCount = useMemo(() => {
    if (filiereFilter === 'all') return 0;
    return weekSchedules.filter(
      (s) => s.filiereCode === filiereFilter && isEdtSchedulePublished(s)
    ).length;
  }, [filiereFilter, weekSchedules]);

  const handleDeleteClassEdt = () => {
    if (!previewGroupe) return;
    const name = previewGroupeDef?.name ?? 'cette classe';
    if (!window.confirm(`Supprimer l'EDT de ${name} pour ${weekLabel} ?`)) return;
    if (clearEdtForGroupe(weekDate, previewGroupe)) {
      refresh();
      toast.success('EDT de la classe supprimé');
    } else {
      toast.message('Aucun EDT à supprimer');
    }
  };

  const handleRemoveCustomClass = () => {
    if (!previewGroupe || !previewGroupeDef) return;
    if (
      !window.confirm(
        `Retirer « ${previewGroupeDef.name} » du pôle ? L'EDT éventuel sera aussi supprimé.`
      )
    ) {
      return;
    }
    clearEdtForGroupe(weekDate, previewGroupe);
    removeCustomEdtGroupe(previewGroupe, establishmentId);
    setGroupeTick((n) => n + 1);
    setPreviewGroupe(null);
    refresh();
    toast.success('Classe retirée');
  };

  const chefEditableIds = useMemo(() => {
    if (!previewSchedule) return new Set<string>();
    return new Set(previewSchedule.blocks.map((b) => b.id));
  }, [previewSchedule]);

  /** Même en-tête / libellés que la page stagiaire (groupe = code OFPPT) */
  const previewEdtMeta = useMemo(() => {
    if (!previewGroupe) return getEstablishmentEdtMeta(establishmentId);
    return getEdtMetaForGroupe(
      previewGroupe,
      previewGroupeDef?.code ?? previewSchedule?.groupeCode ?? getEstablishmentEdtMeta(establishmentId).groupe,
      weekDate,
      { includeDrafts: true }
    );
  }, [previewGroupe, previewGroupeDef, previewSchedule, weekDate, tick]);

  const openChefSession = (mode: EdtChefSessionMode, block: EdtBlock | null = null) => {
    if (!previewGroupe) return;
    let scheduleId = previewSchedule?.id;
    if (!scheduleId) {
      const created = getOrCreateDraftScheduleForGroupe(
        weekDate,
        previewGroupe,
        user?.uid ?? managerActorId
      );
      if (!created.ok) {
        toast.error(created.reason);
        return;
      }
      scheduleId = created.schedule.id;
      refresh();
    }
    setChefSession({ mode, scheduleId, block });
  };

  return (
    <div className="space-y-4">
      <PageBackButton fallbackTo={dashboardPath} className="mb-0 -ml-2" />

      <header className="flex flex-wrap items-center gap-x-3 gap-y-3 sm:gap-4 pb-4 border-b border-neutral-200">
        <div className="min-w-0 text-left">
          <h1 className="text-xl font-bold text-neutral-800">Emplois du temps</h1>
          <p className="text-sm text-neutral-500 mt-0.5">{getEdtPoleLabel(establishmentId)}</p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 ml-auto">
          <div className="flex items-center rounded-lg border border-neutral-200 bg-white shadow-sm">
            <Button variant="ghost" size="sm" className="!px-2" onClick={() => shiftWeek(-7)}>
              <ChevronLeft size={18} />
            </Button>
            <span className="px-3 text-sm font-semibold text-neutral-800 min-w-[100px] text-center">
              {weekLabel}
            </span>
            <Button variant="ghost" size="sm" className="!px-2" onClick={() => shiftWeek(7)}>
              <ChevronRight size={18} />
            </Button>
          </div>

          {!isCurrentWeek && (
            <Button variant="ghost" size="sm" onClick={goToToday}>
              Aujourd&apos;hui
            </Button>
          )}

          <input
            type="date"
            className="h-9 rounded-lg border border-neutral-200 px-2 text-sm text-neutral-700"
            value={weekDate}
            onChange={(e) => {
              if (!e.target.value) return;
              setWeekDate(parseWeekInput(e.target.value));
              setPreviewGroupe(null);
            }}
            aria-label="Aller à une semaine"
          />

          <Button variant="secondary" onClick={() => setShowImport(true)}>
            <Upload size={16} className="mr-1.5" />
            Importer
          </Button>

          {draftCount > 0 && (
            <Button onClick={() => handlePublish()}>
              <Send size={16} className="mr-1.5" />
              Publier ({draftCount})
            </Button>
          )}

          <div className="relative">
            <Button variant="ghost" size="sm" className="!px-2" onClick={() => setMenuOpen((o) => !o)}>
              <MoreVertical size={18} />
            </Button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-full mt-1 z-20 bg-white border border-neutral-200 rounded-lg shadow-lg py-1 min-w-[200px]">
                  <button
                    type="button"
                    className="w-full px-3 py-2 text-left text-sm hover:bg-neutral-50"
                    onClick={() => {
                      setMenuOpen(false);
                      setShowAddGroupe(true);
                    }}
                  >
                    Nouvelle classe
                  </button>
                  {filiereFilter !== 'all' && filiereDraftCount > 0 && (
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left text-sm hover:bg-neutral-50"
                      onClick={() => {
                        setMenuOpen(false);
                        handlePublish({ filiereCode: filiereFilter as EdtFiliereCode });
                      }}
                    >
                      Publier filière {filiereFilter} ({filiereDraftCount})
                    </button>
                  )}
                  {filiereFilter !== 'all' && filierePublishedCount > 0 && (
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left text-sm hover:bg-neutral-50"
                      onClick={() => {
                        setMenuOpen(false);
                        handleUnpublish({ filiereCode: filiereFilter as EdtFiliereCode });
                      }}
                    >
                      Dépublier filière {filiereFilter}
                    </button>
                  )}
                  <button
                    type="button"
                    className="w-full px-3 py-2 text-left text-sm text-danger hover:bg-red-50 disabled:opacity-40"
                    disabled={weekSchedules.length === 0}
                    onClick={() => {
                      setMenuOpen(false);
                      if (window.confirm('Supprimer tous les EDT de cette semaine ?')) {
                        clearEdtWeek(weekDate);
                        setPreviewGroupe(null);
                        refresh();
                        toast.success('Semaine réinitialisée');
                      }
                    }}
                  >
                    Supprimer la semaine
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <EdtWeekStatusBanner
        publishedCount={weekSummary.publishedCount}
        draftCount={weekSummary.draftCount}
        totalCount={weekSummary.totalGroupes}
        missingCount={weekSummary.missingCount}
        isWeekComplete={weekSummary.isWeekComplete}
        weekLabel={weekLabel}
        onImport={() => setShowImport(true)}
      />

      {showIssuesBanner && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 flex gap-3 items-start">
          <AlertTriangle size={18} className="text-warning shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0 text-xs text-amber-900 max-h-24 overflow-y-auto">
            <p className="font-semibold mb-1">Alertes import ({importIssues.length})</p>
            <ul className="list-disc list-inside space-y-0.5">
              {importIssues.map((msg, i) => (
                <li key={`${i}-${msg.slice(0, 20)}`}>{msg}</li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            className="p-1 text-amber-700 hover:bg-amber-100 rounded"
            onClick={() => setDismissedIssues(true)}
            aria-label="Masquer les alertes"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-4 lg:items-stretch lg:min-h-[min(72vh,760px)]">
        <EdtClassSidebar
          filiereFilter={filiereFilter}
          onFiliereFilter={setFiliereFilter}
          allGroupes={allGroupes}
          filteredGroupes={filteredGroupes}
          previewGroupeId={previewGroupe}
          onSelectGroupe={setPreviewGroupe}
          publishedGroupeIds={publishedGroupeIds}
          weekSchedules={weekSchedules}
          isPublished={(id) => publishedGroupeIds.has(id)}
          publishedCount={publishedCount}
          draftCount={draftCount}
          totalCount={allGroupes.length}
          missingCount={weekSummary.missingCount}
          onAddClasse={() => setShowAddGroupe(true)}
        />

        <main className="flex-1 min-w-0 flex flex-col min-h-[280px] lg:min-h-0">
          {!previewGroupe ? (
            <Card className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <p className="text-neutral-600 font-medium">Sélectionnez une classe dans la liste</p>
            </Card>
          ) : !previewSchedule ? (
            <Card className="flex-1 flex flex-col items-center justify-center text-center p-8 gap-4 border-dashed border-2 border-neutral-200 bg-white">
              <div className="w-12 h-12 rounded-full bg-primary-50 flex items-center justify-center">
                <Calendar size={24} className="text-primary-400" />
              </div>
              <div>
                <p className="text-neutral-800 font-semibold">
                  {previewGroupeDef?.name ?? previewGroupeDef?.code}
                </p>
                <p className="text-sm text-neutral-500 mt-1 max-w-sm">
                  Semaine {weekLabel} — importez l&apos;onglet Excel{' '}
                  <span className="font-mono text-neutral-700">{previewGroupeDef?.code}</span> ou
                  saisissez les séances à la main.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center">
                <Button onClick={() => setShowImport(true)}>
                  <Upload size={16} className="mr-1.5" />
                  Importer Excel
                </Button>
                <Button variant="secondary" onClick={() => openChefSession('create')}>
                  <Hand size={16} className="mr-1.5" />
                  Saisie manuelle
                </Button>
              </div>
              {missingGroupes.length > 1 && (
                <p className="text-xs text-neutral-400">
                  {missingGroupes.length} autres classes sans EDT cette semaine
                </p>
              )}
            </Card>
          ) : (
            <div className="flex-1 min-w-0 space-y-2">
              <EdtPreviewToolbar
                className={previewGroupeDef?.name ?? previewSchedule.groupeCode}
                classCode={previewGroupeDef?.code}
                isPublished={isEdtSchedulePublished(previewSchedule)}
                onPublish={() => handlePublish({ groupeId: previewSchedule.groupeId })}
                onUnpublish={() => handleUnpublish({ groupeId: previewSchedule.groupeId })}
                onAddSession={() => openChefSession('create')}
                onImport={() => setShowImport(true)}
                onExportExcel={() => {
                  try {
                    const { start } = getWeekRange(new Date(`${weekDate}T12:00:00`));
                    exportEdtToExcel(
                      previewBlocks,
                      previewEdtMeta,
                      formatEdtWeekPeriod(start)
                    );
                    toast.success('Fichier Excel téléchargé');
                  } catch {
                    toast.error("Erreur lors de l'export Excel");
                  }
                }}
                onPrint={() => window.print()}
                menuItems={[
                  ...(withEdt.length > 1
                    ? [
                        {
                          label: 'Classe précédente',
                          onClick: () =>
                            navIndex > 0 && setPreviewGroupe(withEdt[navIndex - 1].groupeId),
                          disabled: navIndex <= 0,
                        },
                        {
                          label: 'Classe suivante',
                          onClick: () =>
                            navIndex < withEdt.length - 1 &&
                            setPreviewGroupe(withEdt[navIndex + 1].groupeId),
                          disabled: navIndex >= withEdt.length - 1,
                        },
                      ]
                    : []),
                  ...(previewGroupeDef && isCustomEdtGroupe(previewGroupeDef, establishmentId)
                    ? [
                        { label: 'Modifier la classe', onClick: () => setEditGroupeId(previewGroupe) },
                        { label: 'Retirer la classe', onClick: handleRemoveCustomClass, danger: true },
                      ]
                    : []),
                  { label: "Supprimer l'EDT", onClick: handleDeleteClassEdt, danger: true },
                ]}
              />

              {previewBlocks.length > 0 ? (
                <EdtWeekView
                  blocks={previewBlocks}
                  masseBlocks={previewBlocks}
                  meta={previewEdtMeta}
                  weekStartDate={weekDate}
                  showWeekNav={false}
                  showExport={false}
                  showEditChrome={false}
                  editableBlockIds={chefEditableIds}
                  onEditBlock={(b) => openChefSession('edit', b)}
                />
              ) : (
                <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
                  <p className="text-sm text-neutral-600 font-medium">Aucune séance pour l&apos;instant</p>
                  <p className="text-xs text-neutral-500 max-w-xs">
                    Importez un fichier ou ajoutez des séances manuellement.
                  </p>
                  <Button size="sm" onClick={() => openChefSession('create')}>
                    <Plus size={14} className="mr-1" />
                    Ajouter une séance
                  </Button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {showImport && (
        <EdtImportDialog
          weekLabel={weekLabel}
          importing={importing}
          issues={importIssues}
          importMode={importMode}
          onImportModeChange={setImportMode}
          onClose={() => setShowImport(false)}
          onFile={processFile}
        />
      )}

      {showAddGroupe && (
        <EdtAddGroupeDialog
          onClose={() => setShowAddGroupe(false)}
          onAdded={(groupeId) => {
            setGroupeTick((n) => n + 1);
            setPreviewGroupe(groupeId);
          }}
        />
      )}

      {editGroupeId && (
        <EdtEditGroupeDialog
          groupeId={editGroupeId}
          onClose={() => setEditGroupeId(null)}
          onSaved={() => setGroupeTick((n) => n + 1)}
        />
      )}

      {chefSession && (
        <EdtChefSessionModal
          mode={chefSession.mode}
          scheduleId={chefSession.scheduleId}
          block={chefSession.block}
          onClose={() => setChefSession(null)}
          onSaved={refresh}
        />
      )}
    </div>
  );
}
