import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import {
  addDigitalGroupe,
  DIGITAL_FILIERES,
  generateNextGroupeCode,
} from '@/lib/edtCatalog';
import type { DigitalFiliereCode } from '@/types';

interface EdtAddGroupeFormProps {
  onAdded: (groupeId: string) => void;
  onClose: () => void;
}

export function EdtAddGroupeForm({ onAdded, onClose }: EdtAddGroupeFormProps) {
  const [name, setName] = useState('');
  const [filiereCode, setFiliereCode] = useState<DigitalFiliereCode>('DEV');
  const [annee, setAnnee] = useState<'1' | '2'>('1');
  const [saving, setSaving] = useState(false);

  const suggestedCode = useMemo(
    () => generateNextGroupeCode(filiereCode),
    [filiereCode]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const result = addDigitalGroupe({ name, filiereCode, annee });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(`Classe « ${result.groupe.name} » ajoutée`);
    onAdded(result.groupe.groupeId);
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <p className="text-sm font-bold text-neutral-800">Nouvelle classe</p>

      <Input
        label="Nom de la classe"
        id="groupe-name"
        placeholder="ex. DEV WFS 204"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />
      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">Filière</label>
        <Select
          value={filiereCode}
          onChange={(v) => setFiliereCode(v as DigitalFiliereCode)}
          options={DIGITAL_FILIERES.map((f) => ({
            value: f.code,
            label: `${f.code} — ${f.label}`,
          }))}
          aria-label="Filière"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-neutral-700 mb-1">Année</label>
        <Select
          value={annee}
          onChange={(v) => setAnnee(v as '1' | '2')}
          options={[
            { value: '1', label: '1ère année' },
            { value: '2', label: '2ème année' },
          ]}
          aria-label="Année de formation"
        />
      </div>

      <p className="text-[11px] text-neutral-500">
        Identifiant pour l&apos;import Excel :{' '}
        <span className="font-mono text-neutral-700">{suggestedCode}</span>
        <br />
        Retéléchargez le modèle Excel après l&apos;ajout pour obtenir l&apos;onglet de cette classe.
      </p>

      <Button type="submit" className="w-full" disabled={saving}>
        <Plus size={16} className="mr-1" />
        {saving ? 'Ajout…' : 'Ajouter la classe'}
      </Button>
    </form>
  );
}
