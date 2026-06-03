import { useMemo } from 'react';
import { PageBackButton } from '@/components/shared/PageBackButton';
import { EdtWeekView } from '@/components/edt/EdtWeekView';
import { useAuth } from '@/hooks/useAuth';
import { DEMO_GROUPE_ID } from '@/lib/constants';
import { getBlocksForGroupe, getEdtMetaForGroupe } from '@/lib/edtScheduleService';
import { getEdtBlocksForWeek } from '@/lib/edtTimetable';
import { DIGITAL_GROUPES } from '@/lib/edtCatalog';

export function EdtPage() {
  const { user } = useAuth();
  const groupeId = user?.groupeId ?? DEMO_GROUPE_ID;
  const groupeCode =
    DIGITAL_GROUPES.find((g) => g.groupeId === groupeId)?.code ?? 'DEVWFS202';

  const blocks = useMemo(() => {
    const imported = getBlocksForGroupe(groupeId);
    return imported.length ? imported : getEdtBlocksForWeek();
  }, [groupeId]);

  const meta = useMemo(() => getEdtMetaForGroupe(groupeId, groupeCode), [groupeId, groupeCode]);

  return (
    <div className="space-y-4">
      <PageBackButton fallbackTo="/stagiaire/dashboard" className="mb-0 print:hidden" />
      <h1 className="text-xl font-bold text-neutral-800 print:hidden">Emploi du temps</h1>
      <EdtWeekView blocks={blocks} meta={meta} />
    </div>
  );
}
