import { useState, useMemo, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Upload, Megaphone, ClipboardList, FileText } from 'lucide-react';
import { ResourceTypeTabs } from '@/components/shared/ResourceTypeTabs';
import { PublicationTypePicker } from '@/components/formateur/PublicationTypePicker';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ClassSelectCard } from '@/components/formateur/ClassSelectCard';
import { ensureFormateurDemoAssignment } from '@/lib/chefPoleAssignments';
import {
  getClassesForUploadPage,
  getFormateurClassById,
  type FormateurClass,
} from '@/lib/formateurClasses';
import {
  buildFileUrlForDemo,
  getResourcesForClass,
  getStagiaireClassId,
  MAX_STORED_FILE_BYTES,
} from '@/lib/classResources';
import { getModulesForClass } from '@/lib/stagiaireModules';
import { useClassResources } from '@/hooks/useClassResources';
import { useAuth } from '@/hooks/useAuth';
import { PageBackButton } from '@/components/shared/PageBackButton';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { CoursResourceType } from '@/types';

const MODE_HINTS: Record<CoursResourceType, string> = {
  cours: t.formateur.uploadCoursHint,
  tp: t.formateur.uploadTpHint,
  announcement:
    'Rédigez une annonce visible par les stagiaires du module (séance, salle, rappel…)',
};

const FILE_ACCEPT =
  '.pdf,.doc,.docx,.ppt,.pptx,.zip,.rar,.png,.jpg,.jpeg,.txt,.xlsx,.xls';

const TAB_LABELS: Record<CoursResourceType, string> = {
  cours: t.formateur.publishCours,
  tp: t.formateur.publishTp,
  announcement: t.formateur.publishAnnouncement,
};

export function UploadCoursPage() {
  const [searchParams] = useSearchParams();
  const preselectId = searchParams.get('class');
  const { user } = useAuth();
  const formateurId = user?.uid;
  const formateurEmail = user?.email;

  useEffect(() => {
    if (formateurId) ensureFormateurDemoAssignment(formateurId, formateurEmail);
  }, [formateurId, formateurEmail]);

  const classes = useMemo(
    () => getClassesForUploadPage(formateurId, formateurEmail),
    [formateurId, formateurEmail]
  );

  const classesWithCounts = useMemo(
    () =>
      classes.map((cls) => ({
        ...cls,
        resourcesCount: getResourcesForClass(getStagiaireClassId(cls.id)).length,
      })),
    [classes]
  );

  const [publishType, setPublishType] = useState<CoursResourceType>('cours');
  const [selectedClassId, setSelectedClassId] = useState<string | null>(() => {
    if (preselectId && getFormateurClassById(preselectId, formateurId, formateurEmail)) {
      return getStagiaireClassId(preselectId);
    }
    return null;
  });

  const classroom = selectedClassId
    ? getFormateurClassById(selectedClassId, formateurId, formateurEmail) ??
      classesWithCounts.find((c) => c.id === selectedClassId || getStagiaireClassId(c.id) === selectedClassId)
    : undefined;

  const resourceClassId = classroom ? getStagiaireClassId(classroom.id) : undefined;
  const { publish } = useClassResources(resourceClassId);

  const classModules = useMemo(
    () => (resourceClassId ? getModulesForClass(resourceClassId) : []),
    [resourceClassId]
  );

  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);

  useEffect(() => {
    if (!resourceClassId || classModules.length === 0) {
      setSelectedModuleId(null);
      return;
    }
    setSelectedModuleId((prev) =>
      prev && classModules.some((m) => m.id === prev) ? prev : classModules[0].id
    );
  }, [resourceClassId, classModules]);

  const [fileName, setFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [announceTitle, setAnnounceTitle] = useState('');
  const [announceBody, setAnnounceBody] = useState('');

  const formateurName = user?.displayName ?? 'Formateur';
  const selectedModule = useMemo(
    () => classModules.find((m) => m.id === selectedModuleId),
    [classModules, selectedModuleId]
  );

  const moduleOptions = useMemo(
    () =>
      classModules.map((m) => ({
        value: m.id,
        label: `${m.shortLabel} — ${m.name}`,
      })),
    [classModules]
  );

  useEffect(() => {
    setSelectedFile(null);
    setFileName('');
    setAnnounceTitle('');
    setAnnounceBody('');
  }, [publishType, selectedModuleId, selectedClassId]);

  const publishBase = useMemo(() => {
    if (!classroom || !selectedModule) return null;
    return {
      classId: resourceClassId ?? classroom.id,
      groupeCode: classroom.code,
      formateurName,
      moduleId: selectedModule.id,
      moduleName: selectedModule.shortLabel,
    };
  }, [classroom, formateurName, resourceClassId, selectedModule]);

  const selectClass = (cls: FormateurClass) => {
    setSelectedClassId(getStagiaireClassId(cls.id));
  };

  const leaveClass = () => {
    setSelectedClassId(null);
    setSelectedModuleId(null);
    setSelectedFile(null);
    setFileName('');
    setAnnounceTitle('');
    setAnnounceBody('');
  };

  const applySelectedFile = (file: File) => {
    setSelectedFile(file);
    setFileName(file.name);
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) applySelectedFile(file);
    e.target.value = '';
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) applySelectedFile(file);
  };

  const handlePublishUpload = async () => {
    if (!publishBase || publishType === 'announcement') return;
    if (!selectedFile) {
      toast.error(t.formateur.fileRequired);
      return;
    }
    setPublishing(true);
    try {
      const url = await buildFileUrlForDemo(selectedFile);
      if (selectedFile.size > MAX_STORED_FILE_BYTES) {
        toast.info(
          'Fichier > 2 Mo : le téléchargement reste disponible sur cet appareil pendant la session.'
        );
      }
      publish({
        ...publishBase,
        name: fileName.trim() || selectedFile.name,
        type: publishType,
        url,
      });
      setSelectedFile(null);
      setFileName('');
      toast.success(`${t.formateur.publishedToGroup} ${classroom?.code}`);
    } catch {
      toast.error('Impossible de lire le fichier');
    } finally {
      setPublishing(false);
    }
  };

  const handlePublishAnnouncement = () => {
    if (!publishBase) return;
    const title = announceTitle.trim();
    const body = announceBody.trim();
    if (!title || !body) {
      toast.error('Renseignez le titre et le message');
      return;
    }
    publish({
      ...publishBase,
      name: title,
      type: 'announcement',
      content: body,
    });
    setAnnounceTitle('');
    setAnnounceBody('');
    toast.success(`Annonce publiée — ${classroom?.code}`);
  };

  const contentTabs = useMemo(
    () => [
      { id: 'cours' as const, label: t.formateur.publishCours, icon: FileText },
      { id: 'tp' as const, label: t.formateur.publishTp, icon: ClipboardList },
      {
        id: 'announcement' as const,
        label: t.formateur.publishAnnouncement,
        icon: Megaphone,
      },
    ],
    []
  );

  if (!classroom) {
    return (
      <div className="space-y-6">
        <PageBackButton fallbackTo="/formateur/dashboard" />
        <div>
          <h1 className="text-xl font-bold text-neutral-800">{t.nav.uploadCours}</h1>
          <p className="text-sm text-neutral-500 mt-1">{t.formateur.selectClassHint}</p>
        </div>

        <PublicationTypePicker value={publishType} onChange={setPublishType} />

        <section>
          <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-4">
            {t.formateur.chooseGroupHeading}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {classesWithCounts.map((cls) => (
              <ClassSelectCard
                key={cls.id}
                classroom={cls}
                onSelect={selectClass}
              />
            ))}
          </div>
          {classesWithCounts.length === 0 && (
            <p className="text-sm text-neutral-500 mt-3">
              Aucun groupe disponible pour ce compte formateur.
            </p>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageBackButton fallbackTo="/formateur/dashboard" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Button type="button" variant="ghost" size="sm" onClick={leaveClass}>
          {t.formateur.changeClass}
        </Button>
      </div>

      <div
        className="rounded-xl text-white p-5 shadow-card min-h-[5rem] flex flex-col justify-center"
        style={{ backgroundColor: classroom.color }}
      >
        <p className="text-white/80 text-xs uppercase tracking-wider">
          {t.formateur.publishFor}
        </p>
        <p className="text-2xl font-extrabold mt-1 tracking-tight">{classroom.code}</p>
        <p className="text-white/95 font-medium text-sm mt-1">{classroom.title}</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1.5">
          {t.formateur.selectModule}
        </label>
        <Select
          value={selectedModuleId ?? ''}
          onChange={setSelectedModuleId}
          options={moduleOptions}
          placeholder={t.formateur.selectModule}
          className="w-full max-w-md"
          aria-label={t.formateur.selectModule}
        />
      </div>

      <ResourceTypeTabs
        tabs={contentTabs}
        active={publishType}
        onChange={setPublishType}
        ariaLabel={t.formateur.publicationTypes}
      />

      <Card className="border border-neutral-200 shadow-card">
        <p className="text-sm text-neutral-600 mb-4">{MODE_HINTS[publishType]}</p>

        {(publishType === 'cours' || publishType === 'tp') && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              className="sr-only"
              accept={FILE_ACCEPT}
              onChange={onFileInputChange}
            />
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              className={cn(
                'border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors bg-white',
                dragOver
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-primary-200 hover:border-primary-300'
              )}
            >
              <Upload className="mx-auto text-primary-400 mb-3" size={32} />
              <p className="text-sm font-semibold text-neutral-800">
                {t.formateur.chooseFile}
              </p>
              <p className="text-xs text-neutral-500 mt-2">{MODE_HINTS[publishType]}</p>
              <p className="text-xs text-primary-600 mt-1 font-medium">
                {classroom.code} — {TAB_LABELS[publishType]}
              </p>
            </div>
            {selectedFile && (
              <p className="text-sm text-neutral-600 mt-3 truncate">
                {t.formateur.selectedFile} :{' '}
                <span className="font-medium">{selectedFile.name}</span>
              </p>
            )}
            <div className="mt-4">
              <Input
                label={t.formateur.fileNameLabel}
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder={
                  publishType === 'cours' ? 'ex. Cours_Chapitre3.pdf' : 'ex. TP_Hooks.zip'
                }
              />
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                {t.formateur.chooseFile}
              </Button>
              <Button onClick={handlePublishUpload} disabled={!selectedFile || publishing}>
                {publishing ? t.common.loading : t.common.publish}
              </Button>
            </div>
          </>
        )}

        {publishType === 'announcement' && (
          <div className="space-y-4">
            <Input
              label={t.formateur.announcementTitle}
              value={announceTitle}
              onChange={(e) => setAnnounceTitle(e.target.value)}
              placeholder="ex. Séance annulée — 15 juin"
            />
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                {t.formateur.announcementBody}
              </label>
              <textarea
                value={announceBody}
                onChange={(e) => setAnnounceBody(e.target.value)}
                rows={5}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm bg-white focus:border-primary-400 focus:ring-1 focus:ring-primary-400/30 focus:outline-none"
                placeholder="La séance de demain est annulée. Reprise lundi…"
              />
            </div>
            <Button onClick={handlePublishAnnouncement}>{t.common.publish}</Button>
          </div>
        )}
      </Card>
    </div>
  );
}
