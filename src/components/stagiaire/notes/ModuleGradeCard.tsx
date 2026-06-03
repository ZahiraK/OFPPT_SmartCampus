import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { finiteOrNull } from '@/lib/grades';
import { hasPendingGradeReclamation } from '@/lib/gradeReclamation';
import { getGradeDisplayRows, getMoyennesDisplay } from '@/lib/moduleGrades';
import {
  labelAppreciation,
  MODULE_VALIDATION_SEUIL,
} from '@/lib/stagiaireGrades';
import { GradeReclamationModal } from '@/components/stagiaire/notes/GradeReclamationModal';
import type { Demande, ModuleGrade } from '@/types';

interface ModuleGradeCardProps {
  grade: ModuleGrade;
  defaultOpen?: boolean;
  isNew?: boolean;
  demandes?: Demande[];
}

export function ModuleGradeCard({
  grade,
  defaultOpen = false,
  isNew,
  demandes = [],
}: ModuleGradeCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [reclamationOpen, setReclamationOpen] = useState(false);
  const display = getMoyennesDisplay(grade);
  const detailRows = getGradeDisplayRows(grade);
  const gradeId =
    grade.id ?? `${grade.stagiaireId}_${grade.moduleCode}_a${grade.anneeFormation ?? 2}`;
  const pendingReclamation = hasPendingGradeReclamation(demandes, gradeId);

  const appreciationNote = (label: string): number | null => {
    if (label.startsWith('CC')) {
      const n = label === 'CC1' ? 1 : label === 'CC2' ? 2 : 3;
      const key = `cc${n}` as 'cc1' | 'cc2' | 'cc3';
      const absentKey = `${key}Absent` as 'cc1Absent' | 'cc2Absent' | 'cc3Absent';
      if (grade[absentKey]) return null;
      return finiteOrNull(grade[key]);
    }
    return null;
  };

  return (
    <>
      <Card className={isNew ? 'ring-1 ring-primary-200' : undefined}>
        <button
          type="button"
          className="w-full flex items-center justify-between gap-3 text-left -m-1 p-1"
          onClick={() => setOpen(!open)}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-neutral-800">{grade.moduleName}</span>
              {isNew && <Badge variant="info">Nouveau</Badge>}
              <Badge variant={display.status === 'complet' ? 'success' : 'warning'}>
                {display.status === 'complet' ? 'Complet' : 'En cours'}
              </Badge>
              {pendingReclamation && (
                <Badge variant="warning">Réclamation en attente</Badge>
              )}
            </div>
            <p className="text-xs text-neutral-400 mt-1">
              {grade.moduleCode} · {grade.academicYear}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {display.moyenneModuleNum !== null && (
              <Badge variant="info" className="text-sm px-2.5 py-1">
                {display.moyenneModule}/20
              </Badge>
            )}
            {open ? (
              <ChevronUp size={18} className="text-neutral-400" />
            ) : (
              <ChevronDown size={18} className="text-neutral-400" />
            )}
          </div>
        </button>

        {open && (
          <div className="mt-4 pt-4 border-t border-neutral-100">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-neutral-500 uppercase">
                  <th className="text-left py-2 font-medium">Évaluation</th>
                  <th className="text-left">Note</th>
                  <th className="text-left hidden sm:table-cell">Appréciation</th>
                </tr>
              </thead>
              <tbody>
                {detailRows.map((row) => {
                  const note = appreciationNote(row.label);
                  const evalLabel =
                    row.label === 'CC1'
                      ? 'Contrôle continu 1'
                      : row.label === 'CC2'
                        ? 'Contrôle continu 2'
                        : row.label === 'CC3'
                          ? 'Contrôle continu 3'
                          : 'Examen fin de module';
                  return (
                    <tr key={row.label} className="border-t border-neutral-50">
                      <td className="py-2.5 text-neutral-700">{evalLabel}</td>
                      <td className="py-2.5 font-semibold text-neutral-800">
                        {row.value}
                        {row.sub && (
                          <span className="text-xs font-normal text-neutral-500 ml-1">
                            {row.sub}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 hidden sm:table-cell">
                        {row.absent ? (
                          <Badge variant="warning">Absent</Badge>
                        ) : note !== null ? (
                          <Badge variant="success">{labelAppreciation(note)}</Badge>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
                <tr className="border-t border-neutral-100 bg-neutral-50/80">
                  <td className="py-2.5 font-medium text-neutral-600">Moyenne des contrôles</td>
                  <td className="py-2.5 font-bold" colSpan={2}>
                    {display.moyenneControles !== '—'
                      ? `${display.moyenneControles}/20`
                      : '—'}
                  </td>
                </tr>
                <tr className="border-t border-neutral-100 bg-primary-50/50">
                  <td className="py-2.5 font-bold text-primary-700">Moyenne du module</td>
                  <td className="py-2.5 font-bold text-primary-600" colSpan={2}>
                    {display.moyenneModuleNum !== null ? (
                      <>
                        {display.moyenneModule}/20
                        <span className="text-xs font-medium text-neutral-500 ml-2">
                          {display.validated ? '· Validé' : '· Non validé'}
                        </span>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setReclamationOpen(true)}
              >
                Contester / réclamation
              </Button>
              {pendingReclamation && (
                <span className="text-xs text-warning">
                  Une demande est déjà en cours pour ce module
                </span>
              )}
            </div>
          </div>
        )}
      </Card>

      <GradeReclamationModal
        grade={grade}
        open={reclamationOpen}
        onClose={() => setReclamationOpen(false)}
        existingDemandes={demandes}
      />
    </>
  );
}

export function GradesFormulaHelp() {
  return (
    <Card className="!py-4 bg-neutral-50 border-neutral-100">
      <p className="text-sm font-medium text-neutral-800 mb-2">
        Comment sont calculées mes moyennes ?
      </p>
      <ul className="text-sm text-neutral-500 space-y-1 list-disc pl-4">
        <li>Moyenne des contrôles = moyenne de CC1, CC2 et CC3.</li>
        <li>EFM noté sur 40 ; équivalent sur 20 = EFM ÷ 2.</li>
        <li>Moyenne du module = (Moyenne CC + EFM÷2) ÷ 2.</li>
        <li>Seuil de validation : {MODULE_VALIDATION_SEUIL}/20.</li>
      </ul>
      <p className="text-xs text-neutral-400 mt-3">
        En cas d&apos;erreur, utilisez « Contester / réclamation » sur le module concerné ; votre
        demande sera transmise avec les notes affichées au moment de l&apos;envoi.
      </p>
    </Card>
  );
}
