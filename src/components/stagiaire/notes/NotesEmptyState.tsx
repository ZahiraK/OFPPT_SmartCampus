import { Card } from '@/components/ui/Card';
import { labelAnneeFormation } from '@/lib/academicYear';
import type { AnneeFormation } from '@/types';

interface NotesEmptyStateProps {
  selectedAnnee: AnneeFormation;
  isCurrentYear: boolean;
}

export function NotesEmptyState({ selectedAnnee, isCurrentYear }: NotesEmptyStateProps) {
  return (
    <Card>
      <p className="font-medium text-neutral-800">
        Aucune note publiée — {labelAnneeFormation(selectedAnnee)}
      </p>
      <p className="text-sm text-neutral-500 mt-2">
        {isCurrentYear
          ? 'Vos résultats apparaîtront ici après publication par votre formateur. Seules vos notes vous sont visibles.'
          : "Aucun relevé enregistré pour cette année dans l'application."}
      </p>
    </Card>
  );
}
