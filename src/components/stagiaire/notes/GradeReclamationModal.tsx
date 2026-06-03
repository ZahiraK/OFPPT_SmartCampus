import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { AlertCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { createDemande } from '@/lib/demandesService';
import {
  buildGradeReclamationMeta,
  buildGradeReclamationSnapshot,
  buildReclamationMessage,
  hasPendingGradeReclamation,
  RECLAMATION_TARGETS,
  reclamationTargetLabel,
} from '@/lib/gradeReclamation';
import { getMoyennesDisplay } from '@/lib/moduleGrades';
import type { Demande, ModuleGrade, ReclamationTarget } from '@/types';

const schema = z.object({
  target: z.string().min(1, 'Indiquez quel élément vous contestez'),
  motif: z
    .string()
    .min(10, 'Décrivez votre motif (10 caractères minimum)')
    .max(2000, 'Message trop long'),
});

type FormValues = z.infer<typeof schema>;

interface GradeReclamationModalProps {
  grade: ModuleGrade;
  open: boolean;
  onClose: () => void;
  existingDemandes?: Demande[];
  onSubmitted?: () => void;
}

export function GradeReclamationModal({
  grade,
  open,
  onClose,
  existingDemandes = [],
  onSubmitted,
}: GradeReclamationModalProps) {
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const display = getMoyennesDisplay(grade);
  const snap = buildGradeReclamationSnapshot(grade);
  const gradeId =
    grade.id ?? `${grade.stagiaireId}_${grade.moduleCode}_a${grade.anneeFormation ?? 2}`;
  const alreadyPending = hasPendingGradeReclamation(existingDemandes, gradeId);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { target: '', motif: '' },
  });

  const selectedTarget = watch('target') as ReclamationTarget | '';

  useEffect(() => {
    if (open) reset({ target: '', motif: '' });
  }, [open, reset]);

  const onSubmit = async (data: FormValues) => {
    if (!user?.uid) return;
    if (alreadyPending) {
      toast.error('Une réclamation est déjà en attente pour ce module.');
      return;
    }
    const target = data.target as ReclamationTarget;
    const meta = buildGradeReclamationMeta(grade, target);
    setSubmitting(true);
    try {
      await createDemande({
        stagiaireId: user.uid,
        stagiaireName: user.displayName,
        type: 'Réclamation',
        message: buildReclamationMessage(grade, target, data.motif),
        gradeReclamation: meta,
        formateurId: grade.formateurId,
        groupeId: grade.groupeId,
        poleId: grade.poleId,
      });
      toast.success('Réclamation envoyée — vous serez notifié du traitement');
      onSubmitted?.();
      onClose();
    } catch {
      toast.error("Impossible d'envoyer la réclamation");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Contester une note" size="lg">
      <div className="space-y-4">
        <div className="rounded-lg bg-neutral-50 border border-neutral-100 p-4 text-sm">
          <p className="font-semibold text-neutral-800">
            {grade.moduleCode} — {grade.moduleName}
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            {grade.academicYear} · Moyenne module : {display.moyenneModule}/20
          </p>
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3 text-xs text-neutral-600">
            <div>
              <dt className="text-neutral-400">CC1</dt>
              <dd className="font-medium">{snap.cc1}</dd>
            </div>
            <div>
              <dt className="text-neutral-400">CC2</dt>
              <dd className="font-medium">{snap.cc2}</dd>
            </div>
            <div>
              <dt className="text-neutral-400">CC3</dt>
              <dd className="font-medium">{snap.cc3}</dd>
            </div>
            <div>
              <dt className="text-neutral-400">EFM</dt>
              <dd className="font-medium">{snap.efm}</dd>
            </div>
            <div>
              <dt className="text-neutral-400">Moy. CC</dt>
              <dd className="font-medium">{snap.moyenneControles}</dd>
            </div>
            <div>
              <dt className="text-neutral-400">Moy. module</dt>
              <dd className="font-medium text-primary-600">{snap.moyenneModule}</dd>
            </div>
          </dl>
          <p className="text-[11px] text-neutral-400 mt-3">
            Ces valeurs sont enregistrées avec votre demande pour comparaison par le formateur /
            l&apos;administration.
          </p>
        </div>

        {alreadyPending && (
          <div className="flex gap-2 p-3 rounded-lg bg-warning/10 text-warning text-sm">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <p>
              Vous avez déjà une réclamation en attente pour ce module. Consultez l&apos;onglet
              Demandes ou attendez la réponse avant d&apos;en envoyer une nouvelle.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Qu&apos;est-ce que vous contestez ?
            </label>
            <select
              {...register('target')}
              className="w-full h-10 px-3 border border-neutral-200 rounded-lg text-sm bg-white"
              disabled={alreadyPending}
            >
              <option value="">Choisir un élément</option>
              {RECLAMATION_TARGETS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            {errors.target && (
              <p className="text-xs text-danger mt-1">{errors.target.message}</p>
            )}
            {selectedTarget && (
              <p className="text-xs text-neutral-500 mt-1">
                Élément sélectionné : {reclamationTargetLabel(selectedTarget as ReclamationTarget)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Motif détaillé
            </label>
            <textarea
              {...register('motif')}
              rows={5}
              disabled={alreadyPending}
              className="w-full p-3 border border-neutral-200 rounded-lg text-sm resize-y"
              placeholder="Ex. : erreur de saisie sur CC2, note non conforme à la copie corrigée, absence justifiée non prise en compte…"
            />
            {errors.motif && (
              <p className="text-xs text-danger mt-1">{errors.motif.message}</p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={submitting || alreadyPending}>
              {submitting ? 'Envoi…' : 'Envoyer la réclamation'}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
