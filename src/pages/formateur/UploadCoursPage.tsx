import { useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/hooks/useAuth';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS, DEMO_GROUPE_ID, DEMO_MODULE } from '@/lib/constants';
import { getDemoStagiaires } from '@/lib/demoData';
import { loadStoredCours, saveStoredCours } from '@/lib/demoStorage';
import { isDemoMode } from '@/lib/firebase';
import type { CoursFile, CoursVisibility } from '@/types';

export function UploadCoursPage() {
  const { user } = useAuth();
  const { data: files } = useCollection<CoursFile>(COLLECTIONS.cours);
  const [type, setType] = useState<'cours' | 'tp' | 'correction'>('cours');
  const [visibility, setVisibility] = useState<CoursVisibility>('groupe');
  const [targetStagiaireId, setTargetStagiaireId] = useState('');
  const [sessionLabel, setSessionLabel] = useState('');
  const [fileName, setFileName] = useState('');
  const [tpRef, setTpRef] = useState('');

  const tpFiles = useMemo(() => files.filter((f) => f.type === 'tp'), [files]);
  const stagiaires = getDemoStagiaires().filter((s) => s.groupeId === DEMO_GROUPE_ID);

  const onUpload = () => {
    const name = fileName.trim() || `Fichier-${type}-${Date.now()}`;
    const entry: CoursFile = {
      id: `c-${Date.now()}`,
      moduleId: DEMO_MODULE.id,
      moduleName: DEMO_MODULE.name,
      name,
      type,
      uploadDate: new Date(),
      formateurName: user?.displayName ?? 'Formateur',
      formateurId: user?.uid,
      poleId: user?.poleId ?? 'pole-digital',
      groupeId: DEMO_GROUPE_ID,
      visibility,
      targetStagiaireId: visibility === 'personnel' ? targetStagiaireId : undefined,
      sessionLabel: sessionLabel || undefined,
      tpRef: type === 'correction' && tpRef ? tpRef : undefined,
    };

    if (visibility === 'personnel' && !targetStagiaireId) {
      toast.error('Choisissez un stagiaire pour une correction personnelle');
      return;
    }

    if (isDemoMode) {
      const stored = loadStoredCours<CoursFile>();
      saveStoredCours([
        ...stored,
        { ...entry, uploadDate: entry.uploadDate.toISOString() } as unknown as CoursFile,
      ]);
      window.dispatchEvent(new Event('cmc-cours-updated'));
    }
    toast.success(
      visibility === 'personnel'
        ? 'Correction personnelle ajoutée'
        : 'Fichier ajouté pour le groupe'
    );
    setFileName('');
  };

  return (
    <div>
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Upload cours</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4 max-w-2xl">
        <select className="h-10 px-3 border rounded-lg text-sm bg-white" defaultValue={DEMO_MODULE.id}>
          <option>{DEMO_MODULE.name}</option>
        </select>
        <select className="h-10 px-3 border rounded-lg text-sm bg-white" defaultValue={DEMO_GROUPE_ID}>
          <option>Groupe Digital 1</option>
        </select>
      </div>

      <Card className="mb-6">
        <input
          type="text"
          placeholder="Nom du fichier (ex. TP4-API.zip)"
          value={fileName}
          onChange={(e) => setFileName(e.target.value)}
          className="w-full h-10 px-3 border rounded-lg text-sm mb-4"
        />
        <div
          onClick={onUpload}
          className="border-2 border-dashed border-primary-300 rounded-xl p-12 text-center cursor-pointer hover:bg-primary-50 transition-colors"
        >
          <Upload className="mx-auto text-primary-400 mb-2" size={32} />
          <p className="text-sm text-neutral-600">Cliquez pour enregistrer le fichier (démo)</p>
        </div>

        <div className="flex flex-wrap gap-2 mt-4">
          {(['cours', 'tp', 'correction'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`px-3 py-1 rounded-full text-xs font-medium ${
                type === t ? 'bg-primary-400 text-white' : 'bg-neutral-100'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {type === 'tp' && (
          <input
            type="text"
            placeholder="Libellé séance (ex. TP4 — API REST)"
            value={sessionLabel}
            onChange={(e) => setSessionLabel(e.target.value)}
            className="w-full h-10 px-3 border rounded-lg text-sm mt-4"
          />
        )}

        {type === 'correction' && (
          <div className="mt-4 space-y-3">
            <select
              className="h-10 px-3 border rounded-lg text-sm w-full"
              value={tpRef}
              onChange={(e) => setTpRef(e.target.value)}
            >
              <option value="">Lier à un TP (optionnel)</option>
              {tpFiles.map((tp) => (
                <option key={tp.id} value={tp.id}>
                  {tp.sessionLabel ?? tp.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setVisibility('groupe')}
                className={`px-3 py-1 rounded-full text-xs font-medium ${
                  visibility === 'groupe' ? 'bg-primary-400 text-white' : 'bg-neutral-100'
                }`}
              >
                Correction commune (groupe)
              </button>
              <button
                type="button"
                onClick={() => setVisibility('personnel')}
                className={`px-3 py-1 rounded-full text-xs font-medium ${
                  visibility === 'personnel' ? 'bg-primary-400 text-white' : 'bg-neutral-100'
                }`}
              >
                Code source individuel
              </button>
            </div>
            {visibility === 'personnel' && (
              <select
                className="h-10 px-3 border rounded-lg text-sm w-full"
                value={targetStagiaireId}
                onChange={(e) => setTargetStagiaireId(e.target.value)}
              >
                <option value="">Choisir le stagiaire</option>
                {stagiaires.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </Card>

      <h2 className="font-bold text-neutral-800 mt-8 mb-3">Fichiers uploadés</h2>
      <div className="space-y-2">
        {files.map((f) => (
          <Card key={f.id} className="!py-3 flex justify-between items-center">
            <div>
              <p className="font-medium text-sm">{f.name}</p>
              <div className="flex gap-1 mt-1">
                <Badge variant="info">{f.type}</Badge>
                {f.visibility === 'personnel' && (
                  <Badge variant="warning">Individuel</Badge>
                )}
              </div>
            </div>
            <span className="text-xs text-neutral-400">
              {new Date(f.uploadDate).toLocaleDateString('fr-FR')}
            </span>
          </Card>
        ))}
      </div>
    </div>
  );
}
