import { useCallback, useEffect, useMemo, useState } from 'react';
import { normalizePersonKey } from '@/lib/edtCatalog';
import { PageBackButton } from '@/components/shared/PageBackButton';
import { EdtWeekView } from '@/components/edt/EdtWeekView';
import { EdtSessionEditModal } from '@/components/edt/EdtSessionEditModal';
import { useAuth } from '@/hooks/useAuth';
import { ensurePublishedEdtForDemoWeek } from '@/lib/edtDemoSeed';
import {
  getBlocksForGroupe,
  getFormateurEdtClassViews,
  refreshStoredEdtSchedules,
  weekStartIso,
} from '@/lib/edtScheduleService';
import type { EdtBlock } from '@/lib/edtTimetable';
import { cn } from '@/lib/utils';

export function FormateurEdtPage() {
  const { user } = useAuth();
  const [editBlock, setEditBlock] = useState<EdtBlock | null>(null);
  const [weekStart, setWeekStart] = useState(() => weekStartIso(new Date()));
  const [selectedGroupeId, setSelectedGroupeId] = useState<string | null>(null);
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

  const classViews = useMemo(() => {
    void tick;
    if (!user) return [];
    return getFormateurEdtClassViews(user.uid, user.displayName, weekStart);
  }, [user, weekStart, tick]);

  useEffect(() => {
    if (classViews.length === 0) {
      setSelectedGroupeId(null);
      return;
    }
    if (!selectedGroupeId || !classViews.some((v) => v.groupeId === selectedGroupeId)) {
      setSelectedGroupeId(classViews[0].groupeId);
    }
  }, [classViews, selectedGroupeId]);

  const activeView = classViews.find((v) => v.groupeId === selectedGroupeId) ?? classViews[0];

  const classMasseBlocks = useMemo(() => {
    void tick;
    if (!activeView) return [];
    return getBlocksForGroupe(activeView.groupeId, weekStart);
  }, [activeView, weekStart, tick]);

  const editableIds = useMemo(() => {
    if (!user || !activeView) return new Set<string>();
    const key = normalizePersonKey(user.displayName);
    return new Set(
      activeView.blocks
        .filter(
          (b) =>
            b.formateurId === user.uid ||
            normalizePersonKey(b.formateur) === key ||
            normalizePersonKey(b.formateur).includes(key)
        )
        .map((b) => b.id)
    );
  }, [activeView, user]);

  return (
    <div className="space-y-4">
      <PageBackButton fallbackTo="/formateur/dashboard" className="mb-0" />
      <h1 className="text-xl font-bold text-neutral-800">Mon emploi du temps</h1>
      <p className="text-sm text-neutral-500 print:hidden">
        Même affichage que pour les stagiaires (par classe). Cliquez sur une de vos séances pour la
        modifier.
      </p>

      {classViews.length > 1 && (
        <div className="flex flex-wrap gap-2 print:hidden">
          {classViews.map((v) => (
            <button
              key={v.groupeId}
              type="button"
              onClick={() => setSelectedGroupeId(v.groupeId)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-sm font-semibold border transition-colors',
                v.groupeId === activeView?.groupeId
                  ? 'bg-primary-400 text-white border-primary-400'
                  : 'bg-white text-neutral-700 border-neutral-200 hover:border-primary-300'
              )}
            >
              {v.groupeCode}
            </button>
          ))}
        </div>
      )}

      {activeView ? (
        <EdtWeekView
          blocks={activeView.blocks}
          masseBlocks={classMasseBlocks}
          meta={activeView.meta}
          weekStartDate={weekStart}
          onWeekChange={setWeekStart}
          showEditChrome={false}
          editableBlockIds={editableIds}
          onEditBlock={(b) => editableIds.has(b.id) && setEditBlock(b)}
          emptyMessage="Aucune séance publiée pour cette classe cette semaine."
        />
      ) : (
        <EdtWeekView
          blocks={[]}
          meta={{
            institution: 'OFPPT CMC TTA',
            title: 'EMPLOI DU TEMPS PAR GROUPE COURS DU JOUR',
            anneeFormation: '2025/2026',
            groupe: '—',
            masseHoraire: '—',
            annee: '2',
            niveau: '',
            modeFormation: 'Cours du jour',
          }}
          weekStartDate={weekStart}
          onWeekChange={setWeekStart}
          showEditChrome={false}
          emptyMessage="Aucun emploi publié pour cette semaine. Le chef de pôle doit publier l'EDT de votre pôle."
        />
      )}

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
