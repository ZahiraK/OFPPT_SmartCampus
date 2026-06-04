import { useCallback, useEffect, useMemo, useState } from 'react';

import { PageBackButton } from '@/components/shared/PageBackButton';

import { EdtWeekView } from '@/components/edt/EdtWeekView';

import { useAuth } from '@/hooks/useAuth';

import { DEMO_GROUPE_ID } from '@/lib/constants';

import { ensurePublishedEdtForDemoWeek } from '@/lib/edtDemoSeed';

import {
  getBlocksForGroupe,
  getEdtMetaForGroupe,
  refreshStoredEdtSchedules,
  weekStartIso,
} from '@/lib/edtScheduleService';

import { getGroupeById } from '@/lib/edtCatalog';



export function EdtPage() {

  const { user } = useAuth();

  const [weekStart, setWeekStart] = useState(() => weekStartIso(new Date()));

  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick((n) => n + 1), []);



  useEffect(() => {

    ensurePublishedEdtForDemoWeek();

    refreshStoredEdtSchedules();

    refresh();

  }, [refresh]);



  useEffect(() => {

    const onUpdate = () => refresh();

    window.addEventListener('cmc-edt-updated', onUpdate);

    return () => window.removeEventListener('cmc-edt-updated', onUpdate);

  }, [refresh]);



  const groupeId = user?.groupeId ?? DEMO_GROUPE_ID;

  const groupeCode = getGroupeById(groupeId)?.code ?? 'DEVWFS202';



  const blocks = useMemo(() => {

    void tick;

    return getBlocksForGroupe(groupeId, weekStart);

  }, [groupeId, weekStart, tick]);



  const meta = useMemo(

    () => getEdtMetaForGroupe(groupeId, groupeCode, weekStart),

    [groupeId, groupeCode, weekStart, tick]

  );



  return (

    <div className="space-y-4">

      <PageBackButton fallbackTo="/stagiaire/dashboard" className="mb-0 print:hidden" />

      <h1 className="text-xl font-bold text-neutral-800 print:hidden">Emploi du temps</h1>

      <EdtWeekView

        blocks={blocks}

        masseBlocks={blocks}

        meta={meta}

        weekStartDate={weekStart}

        onWeekChange={setWeekStart}

        showEditChrome={false}

        emptyMessage="Aucun emploi du temps publié pour votre classe cette semaine. Le chef de pôle doit publier l'EDT."

      />

    </div>

  );

}

