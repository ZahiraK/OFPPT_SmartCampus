import { useEffect, useMemo, useState } from 'react';
import { Download, Megaphone, ClipboardList, FileText, ChevronLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { ModuleCard } from '@/components/stagiaire/ModuleCard';
import { ResourceTypeTabs } from '@/components/shared/ResourceTypeTabs';
import { useClassResources } from '@/hooks/useClassResources';
import { useAuth } from '@/hooks/useAuth';
import { getStagiaireClassId } from '@/lib/classResources';
import { getFormateurClassById } from '@/lib/formateurClasses';
import {
  getModulesForClass,
  getModuleById,
  resolveResourceModuleId,
  type StagiaireModule,
} from '@/lib/stagiaireModules';
import {
  getUnreadCountForModule,
  markModuleSeen,
  notifyModuleSeenChanged,
} from '@/lib/moduleNotifications';
import { PageBackButton } from '@/components/shared/PageBackButton';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { CoursFile, CoursResourceType } from '@/types';

function resourcesForModule(items: CoursFile[], moduleId: string) {
  return items.filter((i) => resolveResourceModuleId(i.moduleId) === moduleId);
}

function downloadFile(f: CoursFile) {
  if (!f.url) {
    toast.error('Fichier non disponible au téléchargement');
    return;
  }
  const a = document.createElement('a');
  a.href = f.url;
  a.download = f.name;
  a.rel = 'noopener';
  a.click();
}

const EMPTY_BY_TAB: Record<CoursResourceType, string> = {
  cours: t.stagiaire.noCourses,
  tp: t.stagiaire.noTp,
  announcement: t.stagiaire.noAnnouncements,
};

export function CoursPage() {
  const { user } = useAuth();
  const classId = getStagiaireClassId(user?.groupeId);
  const classroom = getFormateurClassById(classId);
  const modules = useMemo(() => getModulesForClass(classId), [classId]);
  const { items, loading } = useClassResources(classId);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [contentTab, setContentTab] = useState<CoursResourceType>('cours');
  const [, setSeenTick] = useState(0);

  useEffect(() => {
    const onSeen = () => setSeenTick((n) => n + 1);
    window.addEventListener('cmc-module-seen-changed', onSeen);
    return () => window.removeEventListener('cmc-module-seen-changed', onSeen);
  }, []);

  const selectedModule = selectedModuleId ? getModuleById(selectedModuleId) : undefined;

  const moduleStats = useMemo(() => {
    return modules.map((mod) => {
      const res = resourcesForModule(items, mod.id);
      return {
        module: mod,
        count: res.length,
        unread: getUnreadCountForModule(mod.id, items),
      };
    });
  }, [modules, items]);

  const openModule = (mod: StagiaireModule) => {
    setSelectedModuleId(mod.id);
    setContentTab('cours');
    markModuleSeen(mod.id);
    notifyModuleSeenChanged();
  };

  const closeModule = () => {
    setSelectedModuleId(null);
    setContentTab('cours');
  };

  const moduleItems = useMemo(
    () => (selectedModuleId ? resourcesForModule(items, selectedModuleId) : []),
    [items, selectedModuleId]
  );

  const coursItems = useMemo(() => moduleItems.filter((f) => f.type === 'cours'), [moduleItems]);
  const tpItems = useMemo(() => moduleItems.filter((f) => f.type === 'tp'), [moduleItems]);
  const announcements = useMemo(
    () => moduleItems.filter((f) => f.type === 'announcement'),
    [moduleItems]
  );

  const tabItems = useMemo(() => {
    if (contentTab === 'cours') return coursItems;
    if (contentTab === 'tp') return tpItems;
    return announcements;
  }, [contentTab, coursItems, tpItems, announcements]);

  const contentTabs = useMemo(
    () => [
      { id: 'cours' as const, label: t.formateur.publishCours, icon: FileText, count: coursItems.length },
      { id: 'tp' as const, label: t.formateur.publishTp, icon: ClipboardList, count: tpItems.length },
      {
        id: 'announcement' as const,
        label: t.formateur.publishAnnouncement,
        icon: Megaphone,
        count: announcements.length,
      },
    ],
    [coursItems.length, tpItems.length, announcements.length]
  );

  if (loading) return <Spinner />;

  if (selectedModule) {
    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:text-primary-700"
        >
          <ChevronLeft size={18} />
          {t.stagiaire.backToModules}
        </button>

        <div
          className="rounded-xl text-white p-5 shadow-card"
          style={{ backgroundColor: selectedModule.color }}
        >
          <p className="text-white/80 text-xs uppercase tracking-wider">{t.stagiaire.module}</p>
          <p className="text-2xl font-extrabold mt-1">{selectedModule.shortLabel}</p>
          <p className="text-white/95 font-medium">{selectedModule.name}</p>
          {classroom && (
            <p className="text-white/70 text-sm mt-2">
              {classroom.code} — {classroom.title}
            </p>
          )}
        </div>

        <ResourceTypeTabs
          tabs={contentTabs}
          active={contentTab}
          onChange={setContentTab}
          ariaLabel={t.nav.cours}
        />

        <Card className="min-h-[200px]">
          {tabItems.length === 0 ? (
            <p className="text-sm text-neutral-500 text-center py-8">{EMPTY_BY_TAB[contentTab]}</p>
          ) : contentTab === 'announcement' ? (
            <div className="space-y-3">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-lg border-l-4 border-l-amber-400 bg-amber-50/60 px-4 py-3"
                >
                  <div className="flex items-start gap-2">
                    <Megaphone size={18} className="text-warning shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-neutral-800">{a.name}</p>
                      {a.content && (
                        <p className="text-sm text-neutral-700 mt-2 whitespace-pre-wrap">{a.content}</p>
                      )}
                      <MetaLine item={a} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {tabItems.map((f) => (
                <div
                  key={f.id}
                  className="flex justify-between items-center gap-3 py-3 border-b border-neutral-100 last:border-0"
                >
                  <div className="min-w-0 flex items-start gap-2">
                    {contentTab === 'tp' ? (
                      <ClipboardList size={18} className="text-primary-400 shrink-0 mt-0.5" />
                    ) : (
                      <FileText size={18} className="text-primary-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-medium text-sm text-neutral-800 truncate">{f.name}</p>
                      <MetaLine item={f} inline />
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!f.url}
                    onClick={() => downloadFile(f)}
                    className="shrink-0"
                  >
                    <Download size={16} className="mr-1" />
                    {t.common.download}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageBackButton fallbackTo="/stagiaire/dashboard" />
      <div>
        <h1 className="text-xl font-bold text-neutral-800">{t.nav.cours}</h1>
        <p className="text-sm text-neutral-500 mt-1">{t.stagiaire.modulesHint}</p>
        {classroom && (
          <p className="text-sm text-neutral-500 mt-1">
            {t.stagiaire.myGroup} :{' '}
            <span className="font-semibold text-primary-600">{classroom.code}</span>
          </p>
        )}
      </div>

      <section>
        <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-4">
          {t.stagiaire.myModules}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {moduleStats.map(({ module, count, unread }) => (
            <ModuleCard
              key={module.id}
              module={module}
              resourceCount={count}
              unreadCount={unread}
              onClick={() => openModule(module)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function MetaLine({ item, inline }: { item: CoursFile; inline?: boolean }) {
  return (
    <p className={cn('text-xs text-neutral-400', inline ? 'mt-1' : 'mt-2')}>
      {item.formateurName} · {item.uploadDate.toLocaleDateString('fr-FR', { dateStyle: 'medium' })}
    </p>
  );
}
