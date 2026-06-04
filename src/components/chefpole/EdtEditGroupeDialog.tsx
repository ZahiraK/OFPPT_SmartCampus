import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import {
  DIGITAL_FILIERES,
  getGroupeById,
  updateCustomDigitalGroupe,
} from '@/lib/edtCatalog';
import type { DigitalFiliereCode } from '@/types';

interface EdtEditGroupeDialogProps {
  groupeId: string;
  onClose: () => void;
  onSaved: () => void;
}

export function EdtEditGroupeDialog({ groupeId, onClose, onSaved }: EdtEditGroupeDialogProps) {
  const def = getGroupeById(groupeId);
  const [name, setName] = useState(def?.name ?? '');
  const [filiereCode, setFiliereCode] = useState<DigitalFiliereCode>(def?.filiereCode ?? 'DEV');
  const [annee, setAnnee] = useState<'1' | '2'>(def?.annee ?? '1');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!def) return;
    setName(def.name);
    setFiliereCode(def.filiereCode);
    setAnnee(def.annee ?? '1');
  }, [def, groupeId]);

  if (!def) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const result = updateCustomDigitalGroupe({ groupeId, name, filiereCode, annee });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success('Classe mise à jour');
    onSaved();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-sm p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-start mb-2">
          <p className="text-sm font-bold text-neutral-800">Modifier la classe</p>
          <button type="button" onClick={onClose} className="p-1 text-neutral-400" aria-label="Fermer">
            <X size={18} />
          </button>
        </div>
        <p className="text-[11px] text-neutral-500 mb-3 font-mono">Code Excel : {def.code}</p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            label="Nom de la classe"
            id="edit-groupe-name"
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
              aria-label="Année"
            />
          </div>
          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </form>
      </div>
    </div>
  );
}
