import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  DEMANDE_STATUS_LABELS,
  formatGradeReclamationSummary,
  reclamationTargetLabel,
} from '@/lib/gradeReclamation';
import type { Demande } from '@/types';

interface DemandeDetailPanelProps {
  demande: Demande;
  onClose: () => void;
}

const statusVariant = (s: Demande['status']) => {
  const map = {
    pending: 'warning',
    processing: 'info',
    closed: 'success',
    rejected: 'danger',
  } as const;
  return map[s];
};

export function DemandeDetailPanel({ demande, onClose }: DemandeDetailPanelProps) {
  const meta = demande.gradeReclamation;

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-sidebar z-50 p-6 overflow-y-auto">
      <Button variant="ghost" onClick={onClose}>
        Fermer
      </Button>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-bold text-neutral-800">{demande.type}</h2>
        <Badge variant={statusVariant(demande.status)}>
          {DEMANDE_STATUS_LABELS[demande.status]}
        </Badge>
      </div>
      <p className="text-xs text-neutral-400 mt-2">
        {new Date(demande.createdAt).toLocaleString('fr-FR')}
      </p>

      {meta && (
        <div className="mt-4 p-4 rounded-lg bg-primary-50/60 border border-primary-100 text-sm">
          <p className="font-semibold text-primary-800">Réclamation de note</p>
          <p className="text-neutral-700 mt-1">
            {meta.moduleCode} — {meta.moduleName}
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            {formatGradeReclamationSummary(meta)} · {meta.academicYear}
          </p>
          <dl className="grid grid-cols-2 gap-2 mt-3 text-xs">
            <div>
              <dt className="text-neutral-400">CC1</dt>
              <dd>{meta.snapshot.cc1}</dd>
            </div>
            <div>
              <dt className="text-neutral-400">CC2</dt>
              <dd>{meta.snapshot.cc2}</dd>
            </div>
            <div>
              <dt className="text-neutral-400">CC3</dt>
              <dd>{meta.snapshot.cc3}</dd>
            </div>
            <div>
              <dt className="text-neutral-400">EFM</dt>
              <dd>{meta.snapshot.efm}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-neutral-400">Contesté</dt>
              <dd className="font-medium">{reclamationTargetLabel(meta.target)}</dd>
            </div>
          </dl>
        </div>
      )}

      <p className="text-sm text-neutral-600 mt-4 whitespace-pre-wrap">{demande.message}</p>

      {demande.formateurReply && (
        <div className="mt-4 p-3 rounded-lg bg-green-50 border border-green-100">
          <p className="text-xs font-medium text-success mb-1">Réponse formateur</p>
          <p className="text-sm text-neutral-700 whitespace-pre-wrap">
            {demande.formateurReply}
          </p>
        </div>
      )}

      {demande.gestionnaireReply && (
        <div className="mt-4 p-3 rounded-lg bg-primary-50 border border-primary-100">
          <p className="text-xs font-medium text-primary-700 mb-1">Réponse gestionnaire</p>
          <p className="text-sm text-neutral-700 whitespace-pre-wrap">
            {demande.gestionnaireReply}
          </p>
        </div>
      )}

      {demande.adminReply && (
        <div className="mt-4 p-3 rounded-lg bg-neutral-50 border border-neutral-100">
          <p className="text-xs font-medium text-neutral-500 mb-1">Réponse administration</p>
          <p className="text-sm text-neutral-700 whitespace-pre-wrap">{demande.adminReply}</p>
        </div>
      )}
    </div>
  );
}
