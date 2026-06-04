import { useState, useMemo, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Upload, Megaphone, ClipboardList, FileText } from 'lucide-react';
import { ResourceTypeTabs } from '@/components/shared/ResourceTypeTabs';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ClassSelectCard } from '@/components/formateur/ClassSelectCard';
import { getFormateurClasses, getFormateurClassById } from '@/lib/formateurClasses';
import { buildFileUrlForDemo, MAX_STORED_FILE_BYTES } from '@/lib/classResources';
import { getModulesForClass } from '@/lib/stagiaireModules';
import { useClassResources } from '@/hooks/useClassResources';
import { useAuth } from '@/hooks/useAuth';
import { PageBackButton } from '@/components/shared/PageBackButton';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { CoursFile, CoursResourceType } from '@/types';

const MODE_HINTS: Record<CoursResourceType, string> = {
  cours: t.formateur.uploadCoursHint,
  tp: t.formateur.uploadTpHint,
  announcement: 'Rédigez une annonce visible par les stagiaires du groupe (séance, salle, rappel…)',
};

export function UploadCoursPage() {
  const [searchParams] = useSearchParams();
  const preselectId = searchParams.get('class');
  const { user } = useAuth();
  const formateurId = user?.uid;
  const classes = getFormateurClasses(formateurId);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(
    () =>
      preselectId && getFormateurClassById(preselectId, formateurId) ? preselectId : null
  );
  const classroom = selectedClassId
    ? getFormateurClassById(selectedClassId, formateurId)
    : undefined;
  const { items, publish } = useClassResources(selectedClassId ?? undefined);

  const [mode, setMode] = useState<CoursResourceType>('cours');
  const [fileName, setFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [announceTitle, setAnnounceTitle] = useState('');
  const [announceBody, setAnnounceBody] = useState('');

  const formateurName = user?.displayName ?? 'Formateur';
  const classModules = useMemo(
    () => (classroom ? getModulesForClass(classroom.id) : []),
    [classroom]
  );
  const [selectedModuleId, setSelectedModuleId] = useState('mod-react');

  const counts = useMemo(() => {
    return {
      cours: items.filter((i) => i.type === 'cours').length,
      tp: items.filter((i) => i.type === 'tp').length,
      announcement: items.filter((i) => i.type === 'announcement').length,
    };
  }, [items]);

  const filteredItems = useMemo(
    () => items.filter((i) => i.type === mode),
    [items, mode]
  );

  useEffect(() => {
    if (classModules.length > 0) setSelectedModuleId(classModules[0].id);
  }, [classroom?.id, classModules]);

  useEffect(() => {
    setSelectedFile(null);
    setFileName('');
  }, [mode]);

  const publishBase = useMemo(() => {
    if (!classroom) return null;
    const mod = classModules.find((m) => m.id === selectedModuleId) ?? classModules[0];
    return {
      classId: classroom.id,
      groupeCode: classroom.code,
      formateurName,
      moduleId: mod?.id ?? 'mod-react',
      moduleName: mod?.shortLabel ?? 'React',
    };
  }, [classroom, formateurName, classModules, selectedModuleId]);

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
    if (!publishBase || (mode !== 'cours' && mode !== 'tp')) return;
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
        type: mode,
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

  if (!classroom) {
    return (
      <div className="space-y-6">
        <PageBackButton fallbackTo="/formateur/dashboard" />
        <div>
          <h1 className="text-xl font-bold text-neutral-800">{t.nav.uploadCours}</h1>
          <p className="text-sm text-neutral-500 mt-1">{t.formateur.selectClassHint}</p>
        </div>

        <Card className="!p-4 bg-primary-50/50 border-primary-100">
          <p className="text-sm font-medium text-neutral-800 mb-2">Types de publication</p>
          <div className="flex flex-wrap gap-2">
            <Badge variant="neutral" className="gap-1">
              <FileText size={14} /> {t.formateur.publishCours}
            </Badge>
            <Badge variant="info" className="gap-1">
              <ClipboardList size={14} /> {t.formateur.publishTp}
            </Badge>
            <Badge variant="warning" className="gap-1">
              <Megaphone size={14} /> {t.formateur.publishAnnouncement}
            </Badge>
          </div>
        </Card>

        <section>
          <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-4">
            {t.formateur.selectClassToPublish}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map((cls) => (
              <ClassSelectCard
                key={cls.id}
                classroom={cls}
                onSelect={(c) => setSelectedClassId(c.id)}
              />
            ))}
          </div>
          {classes.length === 0 && (
            <p className="text-sm text-neutral-500">Aucun groupe disponible pour ce compte formateur.</p>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageBackButton fallbackTo="/formateur/dashboard" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-neutral-800">{t.nav.uploadCours}</h1>
          <p className="text-sm text-neutral-500 mt-1">{t.formateur.visibleToStagiaires}</p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedClassId(null)}>
          {t.formateur.changeClass}
        </Button>
      </div>

      <div
        className="rounded-xl text-white p-5 shadow-card min-h-[5.5rem] flex flex-col justify-center"
        style={{ backgroundColor: classroom.color }}
      >
        <p className="text-white/80 text-xs uppercase tracking-wider">{t.formateur.publishFor}</p>
        <p className="text-3xl font-extrabold mt-1 tracking-tight">{classroom.code}</p>
        <p className="text-white/95 font-medium text-sm mt-1">{classroom.title}</p>
      </div>

      <div className="max-w-md">
        <label className="block text-sm font-medium text-neutral-700 mb-1.5">
          {t.formateur.selectModule}
        </label>
        <select
          value={selectedModuleId}
          onChange={(e) => setSelectedModuleId(e.target.value)}
          className="w-full h-10 px-3 rounded-lg border border-neutral-200 bg-white text-sm focus:border-primary-400 focus:outline-none"
        >
          {classModules.map((m) => (
            <option key={m.id} value={m.id}>
              {m.shortLabel} — {m.name}
            </option>
          ))}
        </select>
      </div>

      <ResourceTypeTabs
        tabs={[
          { id: 'cours', label: t.formateur.publishCours, icon: FileText, count: counts.cours },
          { id: 'tp', label: t.formateur.publishTp, icon: ClipboardList, count: counts.tp },
          {
            id: 'announcement',
            label: t.formateur.publishAnnouncement,
            icon: Megaphone,
            count: counts.announcement,
          },
        ]}
        active={mode}
        onChange={setMode}
        ariaLabel={t.nav.uploadCours}
      />

      <p className="text-xs text-neutral-500 -mt-2">{MODE_HINTS[mode]}</p>

      <Card>
        {(mode === 'cours' || mode === 'tp') && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              className="sr-only"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.rar,.png,.jpg,.jpeg,.txt,.xlsx,.xls"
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
                'border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors',
                dragOver
                  ? 'border-primary-500 bg-primary-100'
                  : 'border-primary-300 hover:bg-primary-50'
              )}
            >
              <Upload className="mx-auto text-primary-400 mb-2" size={32} />
              <p className="text-sm font-medium text-neutral-700">{t.formateur.chooseFile}</p>
              <p className="text-xs text-neutral-500 mt-1">{MODE_HINTS[mode]}</p>
              <p className="text-xs text-neutral-400 mt-2">
                {classroom.code} ·{' '}
                {mode === 'cours' ? t.formateur.publishCours : t.formateur.publishTp}
              </p>
            </div>
            {selectedFile && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-neutral-50 border border-neutral-200 px-3 py-2">
                <div className="min-w-0">
                  <p className="text-xs text-neutral-500">{t.formateur.selectedFile}</p>
                  <p className="text-sm font-medium text-neutral-800 truncate">{selectedFile.name}</p>
                  <p className="text-xs text-neutral-400">
                    {(selectedFile.size / 1024).toFixed(1)} Ko
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedFile(null);
                    setFileName('');
                  }}
                >
                  {t.common.cancel}
                </Button>
              </div>
            )}
            <div className="mt-4">
              <Input
                label={t.formateur.fileNameLabel}
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder={mode === 'cours' ? 'ex. Cours_Chapitre3.pdf' : 'ex. TP_Hooks.zip'}
              />
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()}>
                {t.formateur.chooseFile}
              </Button>
              <Button onClick={handlePublishUpload} disabled={!selectedFile || publishing}>
                {publishing ? t.common.loading : t.common.publish}
              </Button>
            </div>
          </>
        )}

        {mode === 'announcement' && (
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
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-sm focus:border-primary-400 focus:ring-1 focus:ring-primary-400/30 focus:outline-none"
                placeholder="La séance de demain est annulée. Reprise lundi…"
              />
            </div>
            <Button onClick={handlePublishAnnouncement}>{t.common.publish}</Button>
          </div>
        )}
      </Card>

      <section>
        <h2 className="font-bold text-neutral-800 mb-3">
          {mode === 'cours'
            ? t.formateur.publishCours
            : mode === 'tp'
              ? t.formateur.publishTp
              : t.formateur.publishAnnouncement}{' '}
          — {classroom.code} ({filteredItems.length})
        </h2>
        <div className="space-y-2">
          {filteredItems.map((f) => (
            <ResourceRow key={f.id} item={f} />
          ))}
          {filteredItems.length === 0 && (
            <p className="text-sm text-neutral-500">Aucune publication de ce type pour ce groupe.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function ResourceRow({ item }: { item: CoursFile }) {
  const variant =
    item.type === 'announcement' ? 'warning' : item.type === 'tp' ? 'info' : 'neutral';
  const typeLabel =
    item.type === 'announcement'
      ? t.formateur.publishAnnouncement
      : item.type === 'tp'
        ? t.formateur.publishTp
        : t.formateur.publishCours;

  return (
    <Card className="!py-3">
      <div className="flex justify-between items-start gap-3">
        <div>
          <p className="font-medium text-sm text-neutral-800">{item.name}</p>
          {item.content && (
            <p className="text-xs text-neutral-600 mt-1 line-clamp-2">{item.content}</p>
          )}
          <div className="flex flex-wrap gap-1 mt-1">
            {item.moduleName && <Badge variant="info">{item.moduleName}</Badge>}
            <Badge variant={variant}>{typeLabel}</Badge>
          </div>
        </div>
        <span className="text-xs text-neutral-400 shrink-0">
          {item.uploadDate.toLocaleDateString('fr-FR')}
        </span>
      </div>
    </Card>
  );
}
