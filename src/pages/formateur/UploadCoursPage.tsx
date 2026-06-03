import { useState } from 'react';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import type { CoursFile } from '@/types';

export function UploadCoursPage() {
  const { data: files } = useCollection<CoursFile>(COLLECTIONS.cours);
  const [type, setType] = useState<'cours' | 'tp' | 'correction'>('cours');

  const onUpload = () => {
    // Firebase Storage upload when configured
    toast.success('Fichier uploadé');
  };

  return (
    <div>
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Upload cours</h1>
      <select className="h-10 px-3 border rounded-lg mb-4 text-sm w-full max-w-xs">
        <option>Développement Web</option>
        <option>Bases de données</option>
      </select>
      <Card>
        <div
          onClick={onUpload}
          className="border-2 border-dashed border-primary-300 rounded-xl p-12 text-center cursor-pointer hover:bg-primary-50 transition-colors"
        >
          <Upload className="mx-auto text-primary-400 mb-2" size={32} />
          <p className="text-sm text-neutral-600">Glissez vos fichiers ou cliquez pour upload</p>
        </div>
        <div className="flex gap-2 mt-4">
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
      </Card>
      <h2 className="font-bold text-neutral-800 mt-8 mb-3">Fichiers uploadés</h2>
      <div className="space-y-2">
        {files.map((f) => (
          <Card key={f.id} className="!py-3 flex justify-between items-center">
            <div>
              <p className="font-medium text-sm">{f.name}</p>
              <Badge variant="info">{f.type}</Badge>
            </div>
            <span className="text-xs text-neutral-400">{new Date(f.uploadDate).toLocaleDateString('fr-FR')}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
