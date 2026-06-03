import { useMemo, useState } from 'react';
import { Download, Lock } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/hooks/useAuth';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { filterCoursForStagiaire } from '@/lib/coursAccess';
import type { CoursFile } from '@/types';

const TABS = ['cours', 'tp', 'correction'] as const;
const TAB_LABELS = ['Cours', 'TPs', 'Corrections'] as const;

export function CoursPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<(typeof TABS)[number]>('cours');
  const { data: files, loading } = useCollection<CoursFile>(COLLECTIONS.cours);

  const visible = useMemo(
    () => filterCoursForStagiaire(files, user),
    [files, user]
  );

  const filtered = visible.filter((f) => f.type === tab);

  const byModule = filtered.reduce<Record<string, CoursFile[]>>((acc, f) => {
    const key = f.moduleName ?? f.moduleId;
    if (!acc[key]) acc[key] = [];
    acc[key].push(f);
    return acc;
  }, {});

  if (loading) return <Spinner />;

  return (
    <div>
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Cours & ressources</h1>
      <div className="flex gap-2 mb-6">
        {TAB_LABELS.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setTab(TABS[i])}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              tab === TABS[i]
                ? 'bg-primary-400 text-white'
                : 'bg-white text-neutral-600 border border-neutral-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <p className="text-sm text-neutral-500">Aucun fichier pour cette catégorie.</p>
        </Card>
      ) : (
        Object.entries(byModule).map(([mod, modFiles]) => (
          <div key={mod} className="mb-8">
            <h2 className="font-bold text-neutral-700 mb-3">{mod}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {modFiles.map((f) => (
                <Card key={f.id} hover>
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-neutral-800">{f.name}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        <Badge variant="info">{f.type}</Badge>
                        {f.visibility === 'personnel' && (
                          <Badge variant="warning" className="gap-1">
                            <Lock size={10} />
                            Personnel
                          </Badge>
                        )}
                      </div>
                      {f.sessionLabel && (
                        <p className="text-xs text-neutral-500 mt-1">{f.sessionLabel}</p>
                      )}
                      <p className="text-xs text-neutral-400 mt-2">
                        {new Date(f.uploadDate).toLocaleDateString('fr-FR')} · {f.formateurName}
                      </p>
                    </div>
                    <Button size="sm" variant="ghost">
                      <Download size={18} className="text-primary-400" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
