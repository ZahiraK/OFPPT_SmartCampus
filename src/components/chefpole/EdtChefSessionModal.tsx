import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  creneauSessionHours,
  EDT_DAYS,
  EDT_SLOT_DURATION_LABEL,
  formatDurationHours,
  type EdtBlock,
  parseEdtCreneau,
} from '@/lib/edtTimetable';
import {
  addChefEdtBlock,
  deleteChefEdtBlock,
  updateChefEdtBlock,
} from '@/lib/edtScheduleService';

const CRENEAU_OPTIONS = ['S1', 'S2', 'S3', 'S4', 'S1-S2', 'S2-S3', 'S3-S4'];

export type EdtChefSessionMode = 'create' | 'edit';

interface EdtChefSessionModalProps {
  mode: EdtChefSessionMode;
  scheduleId: string;
  block: EdtBlock | null;
  onClose: () => void;
  onSaved: () => void;
}

export function EdtChefSessionModal({
  mode,
  scheduleId,
  block,
  onClose,
  onSaved,
}: EdtChefSessionModalProps) {
  const [module, setModule] = useState('');
  const [formateur, setFormateur] = useState('');
  const [salle, setSalle] = useState('');
  const [jour, setJour] = useState('0');
  const [creneau, setCreneau] = useState('S1');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode === 'create') {
      setModule('');
      setFormateur('');
      setSalle('');
      setJour('0');
      setCreneau('S1');
      setError(null);
      return;
    }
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
  }, [block, mode]);

  const parseCreneau = () => {
    try {
      return parseEdtCreneau(creneau);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Créneau invalide');
      return null;
    }
  };

  const handleSave = () => {
    setSaving(true);
    setError(null);
    const slots = parseCreneau();
    if (!slots) {
      setSaving(false);
      return;
    }

    const payload = {
      module: module.trim(),
      formateur: formateur.trim(),
      salle: salle.trim(),
      day: Number(jour),
      startCol: slots.startCol,
      endCol: slots.endCol,
      manual: true,
    };

    const result =
      mode === 'create'
        ? addChefEdtBlock(scheduleId, payload)
        : block
          ? updateChefEdtBlock(scheduleId, block.id, payload)
          : { ok: false as const, reason: 'Séance introuvable.' };

    setSaving(false);
    if (!result.ok) {
      setError(result.reason ?? 'Enregistrement refusé');
      return;
    }
    toast.success(mode === 'create' ? 'Séance ajoutée' : 'Séance mise à jour');
    onSaved();
    onClose();
  };

  const handleDelete = () => {
    if (!block || !window.confirm('Supprimer cette séance ?')) return;
    setSaving(true);
    const result = deleteChefEdtBlock(scheduleId, block.id);
    setSaving(false);
    if (!result.ok) {
      setError(result.reason ?? 'Suppression impossible');
      return;
    }
    toast.success('Séance supprimée');
    onSaved();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 print:hidden"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100 bg-primary-50/50">
          <div>
            <h3 className="font-bold text-neutral-800">
              {mode === 'create' ? 'Ajouter une séance' : 'Modifier la séance'}
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Complément manuel après import Excel
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-neutral-400 hover:text-neutral-700">
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <Input label="Module" value={module} onChange={(e) => setModule(e.target.value)} required />
          <Input
            label="Formateur"
            value={formateur}
            onChange={(e) => setFormateur(e.target.value)}
            required
          />
          <Input label="Salle" value={salle} onChange={(e) => setSalle(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-neutral-700">Jour</label>
              <select
                className="w-full h-10 mt-1 border border-neutral-200 rounded-lg px-3 text-sm"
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
              <label className="text-sm font-medium text-neutral-700">Créneau</label>
              <select
                className="w-full h-10 mt-1 border border-neutral-200 rounded-lg px-3 text-sm"
                value={creneau}
                onChange={(e) => setCreneau(e.target.value)}
              >
                {CRENEAU_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c} ({formatDurationHours(creneauSessionHours(c))})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-neutral-500 mt-1">
                Durée sélectionnée :{' '}
                <strong>{formatDurationHours(creneauSessionHours(creneau))}</strong>
                {' '}(un créneau = {EDT_SLOT_DURATION_LABEL} · S1–S2 = 2×{EDT_SLOT_DURATION_LABEL})
              </p>
            </div>
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
        </div>

        <div className="flex gap-2 justify-between px-5 py-4 border-t border-neutral-100 bg-neutral-50/80">
          {mode === 'edit' && block ? (
            <Button variant="ghost" className="text-danger" onClick={handleDelete} disabled={saving}>
              <Trash2 size={16} className="mr-1" />
              Supprimer
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose} disabled={saving}>
              Annuler
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Vérification…' : 'Enregistrer'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
