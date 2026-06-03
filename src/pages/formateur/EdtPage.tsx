import { useCallback, useMemo, useState } from 'react';
import { PageBackButton } from '@/components/shared/PageBackButton';
import { EdtWeekView } from '@/components/edt/EdtWeekView';
import { EdtSessionEditModal } from '@/components/edt/EdtSessionEditModal';
import { useAuth } from '@/hooks/useAuth';
import {
  getBlocksForFormateur,
  weekStartIso,
} from '@/lib/edtScheduleService';
import {
  DEFAULT_EDT_META,
  getEdtBlocksForWeek,
  type EdtBlock,
} from '@/lib/edtTimetable';
import { normalizePersonKey } from '@/lib/edtCatalog';

export function FormateurEdtPage() {
  const { user } = useAuth();
  const [editBlock, setEditBlock] = useState<EdtBlock | null>(null);
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

  const weekStart = weekStartIso(new Date());

  const blocks = useMemo(() => {
    void tick;
    if (!user) return [];
    const imported = getBlocksForFormateur(user.uid, user.displayName, weekStart);
    if (imported.length) return imported;
    const key = normalizePersonKey(user.displayName);
    return getEdtBlocksForWeek().filter(
      (b) => normalizePersonKey(b.formateur).includes(key) || key.includes(normalizePersonKey(b.formateur))
    );
  }, [user, weekStart, tick]);

  const editableIds = useMemo(() => {
    if (!user) return new Set<string>();
    const key = normalizePersonKey(user.displayName);
    return new Set(
      blocks
        .filter(
          (b) =>
            b.formateurId === user.uid ||
            normalizePersonKey(b.formateur) === key ||
            normalizePersonKey(b.formateur).includes(key)
        )
        .map((b) => b.id)
    );
  }, [blocks, user]);

  const meta = {
    ...DEFAULT_EDT_META,
    title: 'EMPLOI DU TEMPS FORMATEUR',
    groupe: user?.displayName ?? '—',
  };

  return (
    <div className="space-y-4">
      <PageBackButton fallbackTo="/formateur/dashboard" className="mb-0" />
      <h1 className="text-xl font-bold text-neutral-800">Mon emploi du temps</h1>
      <p className="text-sm text-neutral-500 print:hidden">
        Cliquez sur une de vos séances pour la modifier (vérification des conflits groupe, salle et
        créneau).
      </p>

      <EdtWeekView
        blocks={blocks}
        meta={meta}
        editableBlockIds={editableIds}
        onEditBlock={(b) => editableIds.has(b.id) && setEditBlock(b)}
        emptyMessage="Aucun emploi publié pour cette semaine. Le chef de pôle doit importer le CSV."
      />

      <EdtSessionEditModal
        block={editBlock}
        formateurId={user?.uid ?? ''}
        weekStart={weekStart}
        onClose={() => setEditBlock(null)}
        onSaved={refresh}
      />
    </div>
  );
}
