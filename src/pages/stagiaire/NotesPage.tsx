import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Download, FileSpreadsheet, HelpCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { GradesFormulaHelp, ModuleGradeCard } from '@/components/stagiaire/notes/ModuleGradeCard';
import { NotesEmptyState } from '@/components/stagiaire/notes/NotesEmptyState';
import { NotesLoading } from '@/components/stagiaire/notes/NotesSkeleton';
import { useAuth } from '@/hooks/useAuth';
import { useCollection } from '@/hooks/useFirestore';
import { useStagiaireGrades } from '@/hooks/useStagiaireGrades';
import {
  filterGradesByAnnee,
  getStagiaireAnneeCourante,
  getYearReleveSummary,
  labelAnneeFormation,
} from '@/lib/academicYear';
import { ACADEMIC_YEAR, COLLECTIONS } from '@/lib/constants';
import { exportReleveNotesAnnee, exportStagiairePersonalExcel } from '@/lib/excelGrades';
import {
  getUnreadGradeUpdates,
  markNotesSeen,
  scoreBadgeVariant,
} from '@/lib/stagiaireGrades';
import type { AnneeFormation, Demande, ModuleGrade } from '@/types';

const ANNEE_TABS: { value: AnneeFormation; label: string }[] = [
  { value: 1, label: '1ère année' },
  { value: 2, label: '2ème année' },
];

function sortByUpdatedDesc(a: ModuleGrade, b: ModuleGrade): number {
  return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
}

const tabClass = (active: boolean) =>
  `px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
    active
      ? 'bg-primary-400 text-white'
      : 'bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-50'
  }`;

export function NotesPage() {
  const { user } = useAuth();
  const { data: grades, loading } = useStagiaireGrades();
  const demandesFilter = useCallback(
    (d: Demande) => d.stagiaireId === user?.uid,
    [user?.uid]
  );
  const { data: demandes } = useCollection<Demande>(
    COLLECTIONS.demandes,
    [],
    !!user,
    { postFilter: demandesFilter }
  );
  const anneeCourante = getStagiaireAnneeCourante(user);
  const [selectedAnnee, setSelectedAnnee] = useState<AnneeFormation>(anneeCourante);
  const [helpOpen, setHelpOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedAnnee(anneeCourante);
  }, [anneeCourante]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  const byAnnee = useMemo(
    () => ({
      1: filterGradesByAnnee(grades, 1).sort(sortByUpdatedDesc),
      2: filterGradesByAnnee(grades, 2).sort(sortByUpdatedDesc),
    }),
    [grades]
  );

  const yearGrades = byAnnee[selectedAnnee];
  const academicYear =
    yearGrades[0]?.academicYear ??
    (selectedAnnee === anneeCourante ? ACADEMIC_YEAR : '2024-2025');

  const unread = useMemo(() => getUnreadGradeUpdates(yearGrades), [yearGrades]);
  const releve = getYearReleveSummary(yearGrades);
  const isCurrentYear = selectedAnnee === anneeCourante;

  useEffect(() => {
    return () => {
      if (grades.length > 0) markNotesSeen(grades);
    };
  }, [grades]);

  const onExportModules = () => {
    if (yearGrades.length === 0) {
      toast.info('Aucune note pour cette année');
      return;
    }
    exportStagiairePersonalExcel(yearGrades, user?.displayName ?? 'Stagiaire');
    toast.success('Export téléchargé');
    setExportOpen(false);
  };

  const onExportReleve = () => {
    if (!releve.peutExporter) {
      toast.info('Complétez au moins un module pour générer le relevé');
      return;
    }
    exportReleveNotesAnnee(
      yearGrades,
      {
        cef: user?.cef ?? yearGrades[0]?.cef ?? '',
        displayName: user?.displayName ?? 'Stagiaire',
        filiereLabel: user?.filiereLabel ?? 'Développement Digital',
        groupeLabel: 'Groupe Digital 1',
        anneeFormation: selectedAnnee,
        academicYear,
      },
      releve.moyenneAnnuelle
    );
    toast.success('Relevé annuel téléchargé');
    setExportOpen(false);
  };

  if (loading) return <NotesLoading />;

  const avgVariant =
    releve.moyenneAnnuelle !== '—'
      ? scoreBadgeVariant(Number(releve.moyenneAnnuelle))
      : 'neutral';

  return (
    <div>
      <h1 className="text-xl font-bold text-neutral-800 mb-1">Mes notes</h1>
      <p className="text-sm text-neutral-500 mb-6">
        {labelAnneeFormation(anneeCourante)}
        {user?.filiereLabel && ` · ${user.filiereLabel}`}
        {user?.cef && (
          <span className="text-neutral-400"> · CEF {user.cef}</span>
        )}
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        {ANNEE_TABS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            onClick={() => setSelectedAnnee(value)}
            className={tabClass(selectedAnnee === value)}
          >
            {label}
            {byAnnee[value].length > 0 && (
              <span className="ml-1 opacity-80">({byAnnee[value].length})</span>
            )}
          </button>
        ))}
      </div>

      {unread.length > 0 && isCurrentYear && (
        <Card className="!py-3 mb-4 border-primary-100 bg-primary-50">
          <p className="text-sm text-neutral-700">
            Nouvelle publication :{' '}
            <span className="font-medium text-primary-600">
              {unread.map((g) => g.moduleCode).join(', ')}
            </span>
          </p>
        </Card>
      )}

      <Card className="mb-6 bg-primary-50 border border-primary-100">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-neutral-600">
              Moyenne annuelle — {labelAnneeFormation(selectedAnnee)}
            </p>
            <p className="text-xs text-neutral-400 mt-0.5">Année scolaire {academicYear}</p>
          </div>
          {releve.peutExporter && (
            <Badge variant={avgVariant}>
              {Number(releve.moyenneAnnuelle) >= 10 ? 'Année validée' : 'En progression'}
            </Badge>
          )}
        </div>
        <p className="text-3xl font-bold text-primary-500 mt-2">
          {releve.moyenneAnnuelle === '—'
            ? releve.moyenneAnnuelle
            : `${releve.moyenneAnnuelle}/20`}
        </p>
        <p className="text-xs text-neutral-500 mt-2">
          {releve.modulesComplets} module{releve.modulesComplets > 1 ? 's' : ''} complet
          {releve.modulesComplets > 1 ? 's' : ''} sur {releve.modulesTotal}
          {releve.modulesValides > 0 &&
            ` · ${releve.modulesValides} validé${releve.modulesValides > 1 ? 's' : ''}`}
        </p>
      </Card>

      <div className="flex flex-wrap items-center gap-2 mb-6">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setHelpOpen(!helpOpen)}
        >
          <HelpCircle size={16} className="mr-1" />
          {helpOpen ? 'Masquer' : 'Calcul des moyennes'}
        </Button>

        <div className="relative ml-auto" ref={exportRef}>
          <Button
            variant="secondary"
            size="sm"
            disabled={yearGrades.length === 0}
            onClick={() => setExportOpen((o) => !o)}
          >
            <Download size={16} className="mr-1" />
            Exporter
            <ChevronDown size={14} className="ml-1" />
          </Button>
          {exportOpen && yearGrades.length > 0 && (
            <Card className="absolute right-0 top-full mt-2 z-10 !p-2 min-w-[200px] shadow-card-hover">
              <button
                type="button"
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left rounded-lg hover:bg-neutral-50 disabled:opacity-50"
                disabled={!releve.peutExporter}
                onClick={onExportReleve}
              >
                <FileSpreadsheet size={16} className="text-primary-400 shrink-0" />
                Relevé annuel
              </button>
              <button
                type="button"
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left rounded-lg hover:bg-neutral-50"
                onClick={onExportModules}
              >
                <Download size={16} className="text-neutral-400 shrink-0" />
                Liste des modules
              </button>
            </Card>
          )}
        </div>
      </div>

      {helpOpen && (
        <div className="mb-6">
          <GradesFormulaHelp />
        </div>
      )}

      {yearGrades.length === 0 ? (
        <NotesEmptyState selectedAnnee={selectedAnnee} isCurrentYear={isCurrentYear} />
      ) : (
        <div className="space-y-3">
          {yearGrades.map((g, i) => (
            <ModuleGradeCard
              key={g.id}
              grade={g}
              defaultOpen={i === 0 && isCurrentYear}
              isNew={unread.some((u) => u.id === g.id)}
              demandes={demandes}
            />
          ))}
        </div>
      )}
    </div>
  );
}
