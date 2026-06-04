import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EDT_DAYS, type EdtBlock, parseEdtCreneau } from '@/lib/edtTimetable';
import {
  findScheduleContainingBlock,
  updateChefEdtBlock,
  updateFormateurEdtBlock,
  weekStartIso,
} from '@/lib/edtScheduleService';

const CRENEAU_OPTIONS = ['S1', 'S2', 'S3', 'S4', 'S1-S2', 'S2-S3', 'S3-S4'];

interface EdtSessionEditModalProps {
  block: EdtBlock | null;
  formateurId?: string;
  weekStart?: string;
  mode?: 'formateur' | 'chef';
  onClose: () => void;
  onSaved: () => void;
}

export function EdtSessionEditModal({
  block,
  formateurId = '',
  weekStart,
  mode = 'formateur',
  onClose,
  onSaved,
}: EdtSessionEditModalProps) {
  const [module, setModule] = useState('');
  const [formateur, setFormateur] = useState('');
  const [salle, setSalle] = useState('');
  const [jour, setJour] = useState('0');
  const [creneau, setCreneau] = useState('S1');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!block) return;
    setModule(block.module);
    setFormateur(block.formateur);
    setSalle(block.salle);
    setJour(String(block.day));
    const cols = ['S1', 'S2', 'S3', 'S4'];
    const startIdx = [0, 2, 3, 5].indexOf(block.startCol);
    const endIdx = [0, 2, 3, 5].indexOf(block.endCol);
    if (startIdx >= 0 && endIdx >= 0 && startIdx !== endIdx) {
      setCreneau(`S${startIdx + 1}-S${endIdx + 1}`);
    } else if (startIdx >= 0) {
      setCreneau(cols[startIdx]);
    }
    setError(null);
  }, [block]);

  if (!block) return null;

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    const ws = weekStart ?? weekStartIso(new Date());
    const schedule = findScheduleContainingBlock(block.id, ws);
    if (!schedule) {
      setError('Emploi du temps introuvable pour cette séance.');
      setSaving(false);
      return;
    }

    let startCol = block.startCol;
    let endCol = block.endCol;
    try {
      const parsed = parseEdtCreneau(creneau);
      startCol = parsed.startCol;
      endCol = parsed.endCol;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Créneau invalide');
      setSaving(false);
      return;
    }

    const patch = {
      module: module.trim(),
      salle: salle.trim(),
      day: Number(jour),
      startCol,
      endCol,
      ...(mode === 'chef' ? { formateur: formateur.trim() } : {}),
    };

    const result =
      mode === 'chef'
        ? updateChefEdtBlock(schedule.id, block.id, patch)
        : updateFormateurEdtBlock(schedule.id, block.id, patch, formateurId);

    setSaving(false);
    if (!result.ok) {
      setError(result.reason ?? 'Modification refusée');
      return;
    }
    toast.success('Séance mise à jour');
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 print:hidden">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
        <h3 className="font-bold text-neutral-800">Modifier la séance</h3>
        <p className="text-xs text-neutral-500">
          {mode === 'chef'
            ? 'Vérification des conflits groupe, formateur et salle sur ce créneau.'
            : 'Le système vérifie que le groupe, la salle et votre planning restent libres sur ce créneau.'}
        </p>
        <Input label="Module" value={module} onChange={(e) => setModule(e.target.value)} />
        {mode === 'chef' && (
          <Input
            label="Formateur"
            value={formateur}
            onChange={(e) => setFormateur(e.target.value)}
          />
        )}
        <Input label="Salle" value={salle} onChange={(e) => setSalle(e.target.value)} />
        <div>
          <label className="text-sm font-medium">Jour</label>
          <select
            className="w-full h-10 mt-1 border rounded-lg px-3 text-sm"
            value={jour}
            onChange={(e) => setJour(e.target.value)}
          >
            {EDT_DAYS.map((d, i) => (
              <option key={d} value={String(i)}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Créneau</label>
          <select
            className="w-full h-10 mt-1 border rounded-lg px-3 text-sm"
            value={creneau}
            onChange={(e) => setCreneau(e.target.value)}
          >
            {CRENEAU_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Annuler
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Vérification…' : 'Enregistrer'}
          </Button>
        </div>
      </div>
    </div>
  );
}
