import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { DataTable } from '@/components/shared/DataTable';
import { Spinner } from '@/components/ui/Spinner';
import { DemandeDetailPanel } from '@/components/stagiaire/notes/DemandeDetailPanel';
import { useAuth } from '@/hooks/useAuth';
import { useCollection } from '@/hooks/useFirestore';
import { useStagiaireGrades } from '@/hooks/useStagiaireGrades';
import { COLLECTIONS } from '@/lib/constants';
import { createDemande } from '@/lib/demandesService';
import {
  DEMANDE_STATUS_LABELS,
  formatGradeReclamationSummary,
} from '@/lib/gradeReclamation';
import { GradeReclamationModal } from '@/components/stagiaire/notes/GradeReclamationModal';
import type { Demande, ModuleGrade } from '@/types';

const schema = z.object({
  type: z.string().min(1, 'Choisissez une catégorie'),
  message: z.string().min(10, 'Message trop court (10 caractères min.)'),
});

export function DemandesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<Demande | null>(null);
  const [gradeForReclamation, setGradeForReclamation] = useState<ModuleGrade | null>(null);
  const { data: grades } = useStagiaireGrades();

  const postFilter = useCallback(
    (d: Demande) => d.stagiaireId === user?.uid,
    [user?.uid]
  );

  const { data, loading } = useCollection<Demande>(
    COLLECTIONS.demandes,
    [],
    !!user,
    { postFilter }
  );

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { type: '', message: '' },
  });

  const reclamationDemandes = useMemo(
    () => data.filter((d) => d.gradeReclamation),
    [data]
  );

  useEffect(() => {
    const gradeId = searchParams.get('gradeId');
    const type = searchParams.get('type');
    const message = searchParams.get('message');

    if (gradeId && grades.length > 0) {
      const grade = grades.find((g) => g.id === gradeId || buildGradeKey(g) === gradeId);
      if (grade) {
        setGradeForReclamation(grade);
        setSearchParams({}, { replace: true });
        return;
      }
    }

    if (type || message) {
      reset({
        type: type ?? '',
        message: message ?? '',
      });
      setOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, reset, setSearchParams, grades]);

  const statusVariant = (s: Demande['status']) => {
    const map = {
      pending: 'warning',
      processing: 'info',
      closed: 'success',
      rejected: 'danger',
    } as const;
    return map[s];
  };

  const onSubmit = async (formData: z.infer<typeof schema>) => {
    if (!user?.uid) return;
    try {
      await createDemande({
        stagiaireId: user.uid,
        stagiaireName: user.displayName,
        type: formData.type,
        message: formData.message,
      });
      toast.success('Demande envoyée');
      reset();
      setOpen(false);
    } catch {
      toast.error("Impossible d'envoyer la demande");
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold text-neutral-800">Demandes</h1>
        <Button onClick={() => setOpen(true)} className="hidden sm:flex">
          <Plus size={16} className="mr-1" />
          Nouvelle demande
        </Button>
      </div>

      {reclamationDemandes.length > 0 && (
        <p className="text-sm text-neutral-500 mb-4">
          {reclamationDemandes.length} réclamation
          {reclamationDemandes.length > 1 ? 's' : ''} de note liée
          {reclamationDemandes.length > 1 ? 's' : ''} à vos modules.
        </p>
      )}

      {loading ? (
        <Spinner />
      ) : (
        <DataTable
          columns={[
            { key: 'type', header: 'Catégorie' },
            {
              key: 'subject',
              header: 'Sujet',
              render: (r) =>
                r.gradeReclamation ? (
                  <span className="text-neutral-700">
                    {formatGradeReclamationSummary(r.gradeReclamation)}
                  </span>
                ) : (
                  <span className="text-neutral-500 truncate max-w-[200px] inline-block">
                    {r.message.slice(0, 48)}
                    {r.message.length > 48 ? '…' : ''}
                  </span>
                ),
            },
            {
              key: 'status',
              header: 'Statut',
              render: (r) => (
                <Badge variant={statusVariant(r.status)}>
                  {DEMANDE_STATUS_LABELS[r.status]}
                </Badge>
              ),
            },
            {
              key: 'createdAt',
              header: 'Date',
              render: (r) => new Date(r.createdAt).toLocaleDateString('fr-FR'),
            },
          ]}
          data={data}
          onRowClick={setDetail}
        />
      )}

      <Button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 rounded-full w-14 h-14 !p-0 sm:hidden shadow-card-hover"
      >
        <Plus size={24} />
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title="Nouvelle demande">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <select {...register('type')} className="w-full h-10 px-3 border rounded-lg" defaultValue="">
            <option value="">Catégorie</option>
            <option value="Attestation">Attestation</option>
            <option value="Réclamation">Réclamation (générale)</option>
            <option value="Autre">Autre</option>
          </select>
          {errors.type && <p className="text-xs text-danger">{errors.type.message}</p>}
          <p className="text-xs text-neutral-500 -mt-2">
            Les demandes d&apos;<strong>attestation</strong> sont traitées par le service
            gestionnaire. Pour contester une note, ouvrez le module dans{' '}
            <strong>Mes notes</strong> puis « Contester / réclamation ».
          </p>
          <textarea
            {...register('message')}
            rows={6}
            className="w-full p-3 border rounded-lg text-sm"
            placeholder="Description..."
          />
          {errors.message && <p className="text-xs text-danger">{errors.message.message}</p>}
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            Envoyer
          </Button>
        </form>
      </Modal>

      {detail && <DemandeDetailPanel demande={detail} onClose={() => setDetail(null)} />}

      {gradeForReclamation && (
        <GradeReclamationModal
          grade={gradeForReclamation}
          open
          onClose={() => setGradeForReclamation(null)}
          existingDemandes={data}
          onSubmitted={() => setGradeForReclamation(null)}
        />
      )}
    </div>
  );
}

function buildGradeKey(g: ModuleGrade): string {
  return g.id ?? `${g.stagiaireId}_${g.moduleCode}_a${g.anneeFormation ?? 2}`;
}
