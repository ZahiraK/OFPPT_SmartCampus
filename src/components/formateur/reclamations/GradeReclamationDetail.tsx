import { Badge } from '@/components/ui/Badge';
import {
  DEMANDE_STATUS_LABELS,
  formatGradeReclamationSummary,
  reclamationTargetLabel,
} from '@/lib/gradeReclamation';
import type { Demande } from '@/types';

const statusVariant = (s: Demande['status']) => {
  const map = {
    pending: 'warning',
    processing: 'info',
    closed: 'success',
    rejected: 'danger',
  } as const;
  return map[s];
};

interface GradeReclamationDetailProps {
  demande: Demande;
  showStagiaire?: boolean;
}

export function GradeReclamationDetail({
  demande,
  showStagiaire = true,
}: GradeReclamationDetailProps) {
  const meta = demande.gradeReclamation;
  if (!meta) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={statusVariant(demande.status)}>
          {DEMANDE_STATUS_LABELS[demande.status]}
        </Badge>
        <span className="text-xs text-neutral-400">
          {new Date(demande.createdAt).toLocaleString('fr-FR')}
        </span>
      </div>

      {showStagiaire && (
        <div className="text-sm">
          <p className="font-semibold text-neutral-800">
            {demande.stagiaireName ?? demande.stagiaireId}
          </p>
          {demande.groupeId && (
            <p className="text-xs text-neutral-500">Groupe : {demande.groupeId}</p>
          )}
        </div>
      )}

      <div className="p-4 rounded-lg bg-primary-50/60 border border-primary-100 text-sm">
        <p className="font-semibold text-primary-800">
          {meta.moduleCode} — {meta.moduleName}
        </p>
        <p className="text-xs text-neutral-500 mt-1">
          {formatGradeReclamationSummary(meta)} · {meta.academicYear}
        </p>
        <dl className="grid grid-cols-2 gap-2 mt-3 text-xs">
          <div>
            <dt className="text-neutral-400">CC1</dt>
            <dd className="font-medium">{meta.snapshot.cc1}</dd>
          </div>
          <div>
            <dt className="text-neutral-400">CC2</dt>
            <dd className="font-medium">{meta.snapshot.cc2}</dd>
          </div>
          <div>
            <dt className="text-neutral-400">CC3</dt>
            <dd className="font-medium">{meta.snapshot.cc3}</dd>
          </div>
          <div>
            <dt className="text-neutral-400">EFM</dt>
            <dd className="font-medium">{meta.snapshot.efm}</dd>
          </div>
          <div>
            <dt className="text-neutral-400">Moy. CC</dt>
            <dd>{meta.snapshot.moyenneControles}</dd>
          </div>
          <div>
            <dt className="text-neutral-400">Moy. module</dt>
            <dd className="font-medium text-primary-600">{meta.snapshot.moyenneModule}</dd>
          </div>
          <div className="col-span-2 pt-1 border-t border-primary-100">
            <dt className="text-neutral-400">Élément contesté</dt>
            <dd className="font-semibold text-neutral-800">
              {reclamationTargetLabel(meta.target)}
            </dd>
          </div>
        </dl>
      </div>

      <div>
        <p className="text-xs font-medium text-neutral-500 mb-1">Motif du stagiaire</p>
        <p className="text-sm text-neutral-700 whitespace-pre-wrap">{demande.message}</p>
      </div>

      {demande.formateurReply && (
        <div className="p-3 rounded-lg bg-green-50 border border-green-100">
          <p className="text-xs font-medium text-success mb-1">Votre réponse</p>
          <p className="text-sm text-neutral-700 whitespace-pre-wrap">
            {demande.formateurReply}
          </p>
        </div>
      )}

      {demande.adminReply && (
        <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-100">
          <p className="text-xs font-medium text-neutral-500 mb-1">Réponse administration</p>
          <p className="text-sm text-neutral-700 whitespace-pre-wrap">{demande.adminReply}</p>
        </div>
      )}
    </div>
  );
}
