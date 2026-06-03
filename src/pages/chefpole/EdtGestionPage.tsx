import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  Circle,
  AlertTriangle,
  Trash2,
  BookOpen,
  Users,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { PageBackButton } from '@/components/shared/PageBackButton';
import { StatCard } from '@/components/shared/StatCard';
import { EdtWeekView } from '@/components/edt/EdtWeekView';
import { useAuth } from '@/hooks/useAuth';
import {
  DIGITAL_FILIERES,
  DIGITAL_GROUPES,
  groupesForFiliere,
} from '@/lib/edtCatalog';
import { parseEdtCsvFile } from '@/lib/edtCsv';
import {
  downloadEdtExcelTemplate,
  isEdtExcelFile,
  parseEdtExcelFile,
  parseEdtTemplateExamples,
} from '@/lib/edtExcel';
import type { ParseEdtImportResult } from '@/lib/edtImportParse';
import {
  clearEdtWeek,
  getScheduleForGroupe,
  getSchedulesForWeek,
  importEdtFromCsvRows,
  parseWeekInput,
  weekStartIso,
} from '@/lib/edtScheduleService';
import type { EdtImportResult } from '@/lib/edtScheduleService';
import { DEFAULT_EDT_META } from '@/lib/edtTimetable';
import type { DigitalFiliereCode } from '@/types';
import { cn, getWeekRange } from '@/lib/utils';

const FILIERE_ACCENT: Record<
  DigitalFiliereCode,
  { ring: string; tab: string; chip: string }
> = {
  ID: {
    ring: 'ring-violet-400',
    tab: 'bg-violet-100 text-violet-800 border-violet-200',
    chip: 'bg-violet-500',
  },
  DEV: {
    ring: 'ring-primary-400',
    tab: 'bg-primary-100 text-primary-800 border-primary-200',
    chip: 'bg-primary-500',
  },
  DD: {
    ring: 'ring-amber-400',
    tab: 'bg-amber-100 text-amber-900 border-amber-200',
    chip: 'bg-amber-500',
  },
};

type FiliereFilter = 'all' | DigitalFiliereCode;

export function EdtGestionPage() {
  const { user } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [weekDate, setWeekDate] = useState(() => weekStartIso(new Date()));
  const [importing, setImporting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [previewGroupe, setPreviewGroupe] = useState<string | null>(null);
  const [filiereFilter, setFiliereFilter] = useState<FiliereFilter>('all');
  const [showHelp, setShowHelp] = useState(false);
  const [tick, setTick] = useState(0);
  const [lastImport, setLastImport] = useState<EdtImportResult | null>(null);
  const [parseErrors, setParseErrors] = useState<string[]>([]);

  const refresh = useCallback(() => setTick((n) => n + 1), []);

  const weekLabel = useMemo(() => {
    const { label } = getWeekRange(new Date(`${weekDate}T12:00:00`));
    return label;
  }, [weekDate]);

  const weekSchedules = useMemo(() => {
    void tick;
    return getSchedulesForWeek(weekDate);
  }, [weekDate, tick]);

  const totalSeances = useMemo(
    () => weekSchedules.reduce((n, s) => n + s.blocks.length, 0),
    [weekSchedules]
  );

  const publishedGroupeIds = useMemo(
    () => new Set(weekSchedules.map((s) => s.groupeId)),
    [weekSchedules]
  );

  const filieresComplete = useMemo(
    () =>
      DIGITAL_FILIERES.filter((f) =>
        groupesForFiliere(f.code).every((g) => publishedGroupeIds.has(g.groupeId))
      ).length,
    [publishedGroupeIds]
  );

  const shiftWeek = (deltaDays: number) => {
    const d = new Date(`${weekDate}T12:00:00`);
    d.setDate(d.getDate() + deltaDays);
    setWeekDate(weekStartIso(d));
    setPreviewGroupe(null);
    setLastImport(null);
    setParseErrors([]);
  };

  const applyImport = (rows: ParseEdtImportResult['rows'], parseErrs: string[]) => {
    const monday = parseWeekInput(weekDate);
    setWeekDate(monday);
    const result = importEdtFromCsvRows(
      rows,
      new Date(`${monday}T12:00:00`),
      user?.uid ?? 'chef-pole'
    );
    setLastImport(result);
    setParseErrors(parseErrs);
    refresh();

    if (result.groupeCount === 0) {
      toast.error(
        result.warnings[0] ?? parseErrs[0] ?? 'Aucune séance importée. Vérifiez le fichier.'
      );
      return;
    }

    const first = result.schedules[0];
    if (first) {
      setPreviewGroupe(first.groupeId);
      setFiliereFilter(first.filiereCode);
    }

    toast.success(
      `${result.groupeCount} groupe(s) · ${result.sessionsCreated} séance(s) — semaine du ${monday}`
    );
  };

  const processFile = async (file: File) => {
    const isCsv = file.name.toLowerCase().endsWith('.csv');
    if (!isEdtExcelFile(file) && !isCsv) {
      toast.error('Choisissez un fichier Excel (.xlsx ou .xls)');
      return;
    }
    setImporting(true);
    try {
      const parsed = isEdtExcelFile(file)
        ? await parseEdtExcelFile(file)
        : parseEdtCsvFile(await file.text());
      const { rows, errors } = parsed;
      if (errors.length > 0 && rows.length === 0) {
        setParseErrors(errors);
        toast.error(errors[0]);
        return;
      }
      applyImport(rows, errors);
    } catch {
      toast.error('Fichier Excel illisible ou format incorrect');
    } finally {
      setImporting(false);
    }
  };

  const handleClearWeek = () => {
    if (weekSchedules.length === 0) {
      toast.message('Aucun emploi à supprimer pour cette semaine.');
      return;
    }
    if (
      !window.confirm(
        `Supprimer les ${weekSchedules.length} emploi(s) de la semaine du ${weekDate} ?`
      )
    ) {
      return;
    }
    const n = clearEdtWeek(weekDate);
    setPreviewGroupe(null);
    setLastImport(null);
    setParseErrors([]);
    refresh();
    toast.success(`${n} emploi(s) supprimé(s).`);
  };

  const previewSchedule = useMemo(() => {
    void tick;
    return previewGroupe ? getScheduleForGroupe(previewGroupe, weekDate) : undefined;
  }, [previewGroupe, weekDate, tick]);

  const filteredGroupes = useMemo(() => {
    if (filiereFilter === 'all') return DIGITAL_GROUPES;
    return groupesForFiliere(filiereFilter);
  }, [filiereFilter]);

  const issues = [...parseErrors, ...(lastImport?.warnings ?? [])];

  return (
    <div className="space-y-6 pb-8">
      <PageBackButton fallbackTo="/chefpole/dashboard" />

      {/* En-tête */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-primary uppercase tracking-wide">
            Pôle Digital / AI
          </p>
          <h1 className="text-2xl font-bold text-neutral-800 mt-1">Gestion des emplois du temps</h1>
          <p className="text-sm text-neutral-500 mt-1 max-w-xl">
            Importez un fichier Excel hebdomadaire : répartition automatique par filière (ID, DEV,
            DD), groupe et formateur.
          </p>
        </div>

        <Card className="!p-3 flex items-center gap-2 shrink-0">
          <Button variant="ghost" size="sm" onClick={() => shiftWeek(-7)} aria-label="Semaine précédente">
            <ChevronLeft size={20} />
          </Button>
          <div className="text-center min-w-[160px]">
            <p className="text-[10px] uppercase text-neutral-500 font-semibold">Semaine</p>
            <p className="text-sm font-bold text-neutral-800">{weekLabel}</p>
            <p className="text-[10px] text-neutral-400">Lundi {weekDate}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => shiftWeek(7)} aria-label="Semaine suivante">
            <ChevronRight size={20} />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setWeekDate(weekStartIso(new Date()))}>
            Auj.
          </Button>
        </Card>
      </div>

      {/* Indicateurs */}
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard
          icon={<Users size={22} />}
          label="Groupes publiés"
          value={`${publishedGroupeIds.size} / ${DIGITAL_GROUPES.length}`}
          trend={
            publishedGroupeIds.size > 0
              ? { value: `${Math.round((publishedGroupeIds.size / DIGITAL_GROUPES.length) * 100)} %`, up: true }
              : undefined
          }
        />
        <StatCard
          icon={<Clock size={22} />}
          label="Séances cette semaine"
          value={String(totalSeances)}
          iconBg="bg-amber-100 text-amber-700"
        />
        <StatCard
          icon={<BookOpen size={22} />}
          label="Filières complètes"
          value={`${filieresComplete} / ${DIGITAL_FILIERES.length}`}
          iconBg="bg-violet-100 text-violet-700"
        />
      </div>

      <div className="grid xl:grid-cols-5 gap-6 items-start">
        {/* Colonne gauche : import + groupes */}
        <div className="xl:col-span-2 space-y-4">
          <Card className="space-y-4">
            <h2 className="font-bold text-neutral-800 flex items-center gap-2">
              <Upload size={18} className="text-primary" />
              Publier la semaine
            </h2>

            <ol className="text-sm space-y-2 text-neutral-600">
              <li className="flex gap-2">
                <span className="font-bold text-primary shrink-0">1.</span>
                Téléchargez le modèle Excel officiel (.xlsx).
              </li>
              <li className="flex gap-2">
                <span className="font-bold text-primary shrink-0">2.</span>
                Remplissez une ligne par séance (groupe, jour, créneau S1–S4).
              </li>
              <li className="flex gap-2">
                <span className="font-bold text-primary shrink-0">3.</span>
                Importez le fichier Excel pour la semaine affichée ci-dessus.
              </li>
            </ol>

            <div
              className={cn(
                'rounded-xl border-2 border-dashed p-6 text-center transition-colors',
                dragOver ? 'border-primary bg-primary-50' : 'border-neutral-200 bg-neutral-50/80'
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
                if (f) void processFile(f);
              }}
            >
              <Upload className="mx-auto text-neutral-400 mb-2" size={28} />
              <p className="text-sm font-medium text-neutral-700">
                Glissez votre fichier Excel ici ou
              </p>
              <Button
                className="mt-3"
                disabled={importing}
                onClick={() => fileRef.current?.click()}
              >
                {importing ? 'Import en cours…' : 'Choisir un fichier'}
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void processFile(f);
                  e.target.value = '';
                }}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => downloadEdtExcelTemplate()}>
                <Download size={14} className="mr-1" />
                Modèle Excel
              </Button>
              <Button variant="secondary" size="sm" onClick={() => {
                const { rows, errors } = parseEdtTemplateExamples();
                if (!rows.length) {
                  setParseErrors(errors);
                  toast.error(errors[0] ?? 'Modèle vide');
                  return;
                }
                applyImport(rows, errors);
              }}>
                <FileSpreadsheet size={14} className="mr-1" />
                Exemple démo
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-neutral-500"
                onClick={() => setShowHelp((v) => !v)}
              >
                {showHelp ? 'Masquer aide' : 'Colonnes Excel'}
              </Button>
            </div>

            {showHelp && (
              <div className="rounded-lg bg-neutral-100 p-3 text-xs text-neutral-700 space-y-2 overflow-x-auto">
                <p className="font-semibold">Feuille « Saisie » — colonnes</p>
                <code className="block whitespace-nowrap text-[10px]">
                  filiere_code · groupe_code · jour · creneau · module · formateur · salle · type
                </code>
                <p className="mt-1">Codes groupes : feuille « Référence » du modèle.</p>
                <p>
                  <strong>filiere_code</strong> : ID · DEV · DD —{' '}
                  <strong>creneau</strong> : S1, S2, S3, S4 ou S1-S2
                </p>
              </div>
            )}

            {issues.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm max-h-36 overflow-y-auto">
                <p className="font-semibold text-amber-900 flex items-center gap-1 mb-2">
                  <AlertTriangle size={14} />
                  {issues.length} alerte(s)
                </p>
                <ul className="space-y-1 text-amber-900 list-disc list-inside">
                  {issues.map((msg) => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}

            {lastImport && lastImport.groupeCount > 0 && (
              <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">
                <p className="font-semibold flex items-center gap-1">
                  <CheckCircle2 size={16} />
                  Dernier import réussi
                </p>
                <p className="mt-1">
                  {lastImport.groupeCount} groupe(s) · {lastImport.sessionsCreated} séance(s) ·{' '}
                  {lastImport.rowCount} ligne(s) lues
                </p>
              </div>
            )}
          </Card>

          {/* Filières & groupes */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-neutral-800">Filières & groupes</h3>
              <Button
                variant="ghost"
                size="sm"
                className="text-danger hover:bg-red-50"
                onClick={handleClearWeek}
                disabled={weekSchedules.length === 0}
              >
                <Trash2 size={14} className="mr-1" />
                Vider semaine
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFiliereFilter('all')}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors',
                  filiereFilter === 'all'
                    ? 'bg-neutral-800 text-white border-neutral-800'
                    : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300'
                )}
              >
                Toutes
              </button>
              {DIGITAL_FILIERES.map((fil) => {
                const groupes = groupesForFiliere(fil.code);
                const pub = groupes.filter((g) => publishedGroupeIds.has(g.groupeId)).length;
                return (
                  <button
                    key={fil.code}
                    type="button"
                    onClick={() => setFiliereFilter(fil.code)}
                    className={cn(
                      'px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors',
                      filiereFilter === fil.code
                        ? FILIERE_ACCENT[fil.code].tab
                        : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300'
                    )}
                  >
                    {fil.code} ({pub}/{groupes.length})
                  </button>
                );
              })}
            </div>

            <ul className="space-y-1 max-h-[320px] overflow-y-auto pr-1">
              {filteredGroupes.map((g) => {
                const schedule = weekSchedules.find((s) => s.groupeId === g.groupeId);
                const published = Boolean(schedule);
                const selected = previewGroupe === g.groupeId;
                const fil = DIGITAL_FILIERES.find((f) => f.code === g.filiereCode)!;

                return (
                  <li key={g.code}>
                    <button
                      type="button"
                      disabled={!published}
                      onClick={() => published && setPreviewGroupe(g.groupeId)}
                      className={cn(
                        'w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors',
                        published && 'hover:bg-neutral-50 cursor-pointer',
                        !published && 'opacity-50 cursor-not-allowed',
                        selected && published && `ring-2 ${FILIERE_ACCENT[g.filiereCode].ring} bg-white`
                      )}
                    >
                      {published ? (
                        <CheckCircle2 size={18} className="text-success shrink-0" />
                      ) : (
                        <Circle size={18} className="text-neutral-300 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm text-neutral-800 truncate">
                          {g.code}
                        </p>
                        <p className="text-xs text-neutral-500 truncate">{g.name}</p>
                      </div>
                      <span
                        className={cn(
                          'text-[10px] font-bold text-white px-1.5 py-0.5 rounded',
                          FILIERE_ACCENT[g.filiereCode].chip
                        )}
                      >
                        {fil.code}
                      </span>
                      {published && schedule ? (
                        <Badge variant="info">{schedule.blocks.length} séances</Badge>
                      ) : (
                        <Badge variant="neutral">Non publié</Badge>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>

        {/* Colonne droite : aperçu */}
        <div className="xl:col-span-3 space-y-4">
          {previewSchedule ? (
            <Card className="!p-0 overflow-hidden">
              <div className="px-5 py-4 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-3 bg-neutral-50/80">
                <div>
                  <p className="text-xs font-bold text-primary uppercase">
                    {previewSchedule.filiereCode} — {DIGITAL_FILIERES.find((f) => f.code === previewSchedule.filiereCode)?.label}
                  </p>
                  <h3 className="text-lg font-bold text-neutral-800">
                    {previewSchedule.groupeCode}
                  </h3>
                  <p className="text-sm text-neutral-500">
                    {previewSchedule.blocks.length} séance(s) · masse {previewSchedule.meta.masseHoraire}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const idx = filteredGroupes.findIndex((g) => g.groupeId === previewGroupe);
                      for (let i = idx - 1; i >= 0; i--) {
                        if (publishedGroupeIds.has(filteredGroupes[i].groupeId)) {
                          setPreviewGroupe(filteredGroupes[i].groupeId);
                          return;
                        }
                      }
                    }}
                  >
                    Précédent
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const idx = filteredGroupes.findIndex((g) => g.groupeId === previewGroupe);
                      for (let i = idx + 1; i < filteredGroupes.length; i++) {
                        if (publishedGroupeIds.has(filteredGroupes[i].groupeId)) {
                          setPreviewGroupe(filteredGroupes[i].groupeId);
                          return;
                        }
                      }
                    }}
                  >
                    Suivant
                  </Button>
                </div>
              </div>
              <div className="p-4">
                <EdtWeekView
                  blocks={previewSchedule.blocks}
                  meta={{
                    ...DEFAULT_EDT_META,
                    groupe: previewSchedule.meta.groupe,
                    annee: previewSchedule.meta.annee ?? '2',
                    masseHoraire:
                      previewSchedule.meta.masseHoraire ?? DEFAULT_EDT_META.masseHoraire,
                  }}
                  showWeekNav={false}
                  showExport
                />
              </div>
            </Card>
          ) : (
            <Card className="text-center py-16 px-6">
              <Calendar className="mx-auto text-neutral-300 mb-4" size={48} />
              <h3 className="font-bold text-neutral-800 text-lg">Aucun aperçu sélectionné</h3>
              <p className="text-sm text-neutral-500 mt-2 max-w-md mx-auto">
                {weekSchedules.length === 0
                  ? 'Importez un Excel ou chargez l’exemple démo pour publier les emplois de la semaine.'
                  : 'Sélectionnez un groupe publié dans la liste à gauche pour afficher son emploi du temps.'}
              </p>
              {weekSchedules.length === 0 && (
                <Button className="mt-6" variant="secondary" onClick={() => {
                  const { rows, errors } = parseEdtTemplateExamples();
                  if (rows.length) applyImport(rows, errors);
                }}>
                  <FileSpreadsheet size={16} className="mr-1" />
                  Charger l&apos;exemple démo
                </Button>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
