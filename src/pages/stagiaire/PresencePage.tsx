import { useState, useEffect } from 'react';
import { History, Info, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { StatCard } from '@/components/shared/StatCard';
import { DataTable } from '@/components/shared/DataTable';
import { resolveStagiaireId } from '@/lib/stagiaireId';
import { useAuthStore } from '@/store/authStore';
import { fetchPresencesForStagiaire } from '@/services/absenceWorkflowService';
import { submitJustification } from '@/services/justificationService';
import { t } from '@/lib/i18n';
import { PageBackButton } from '@/components/shared/PageBackButton';
import type { Presence } from '@/types';

const methodLabel: Record<string, string> = {
  facial: 'Présentiel (scan)',
  code: 'En ligne',
  manual: 'En ligne / manuel',
};

export function PresencePage() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedPresence, setSelectedPresence] = useState<Presence | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [myPresences, setMyPresences] = useState<Presence[]>([]);
  const [loading, setLoading] = useState(true);
  const user = useAuthStore((s) => s.user);

  const stagiaireId = resolveStagiaireId(user) || 'stag-001';

  useEffect(() => {
    (async () => {
      setLoading(true);
      const list = await fetchPresencesForStagiaire(stagiaireId);
      setMyPresences(list as Presence[]);
      setLoading(false);
    })();
  }, [stagiaireId]);

  const presentCount = myPresences.filter((p) => p.status === 'présent').length;
  const absentCount = myPresences.filter((p) => p.status === 'absent').length;

  const openJustification = (p: Presence) => {
    setSelectedPresence(p);
    setFile(null);
    setNote('');
    setUploadOpen(true);
  };

  const handleSubmitJustification = async () => {
    if (!selectedPresence || !file) {
      toast.error('Choisissez un fichier (PDF ou image)');
      return;
    }
    setSubmitting(true);
    try {
      await submitJustification({
        stagiaireId,
        stagiaireName: user?.displayName ?? 'Stagiaire',
        sessionId: selectedPresence.sessionId,
        presenceId: selectedPresence.id ?? `${selectedPresence.sessionId}_${stagiaireId}`,
        moduleName: selectedPresence.moduleName,
        file,
        note,
      });
      toast.success('Justificatif envoyé au gestionnaire');
      setUploadOpen(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erreur envoi';
      toast.error(msg.length > 120 ? `${msg.slice(0, 120)}…` : msg);
      console.error('submitJustification', e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageBackButton fallbackTo="/stagiaire/dashboard" />
      <h1 className="text-xl font-bold text-neutral-800 mb-2">Présence</h1>
      <p className="text-sm text-neutral-500 mb-4">{t.presence.myActivities}</p>

      <Card className="mb-6 !bg-primary-50 border border-primary-100">
        <div className="flex gap-3">
          <Info className="text-primary-500 shrink-0 mt-0.5" size={20} />
          <p className="text-sm text-neutral-700 leading-relaxed">
            En cas d&apos;absence, vous recevez une <strong>notification</strong>. Déposez votre
            justificatif ici : il sera envoyé au <strong>gestionnaire</strong>. À partir de 3 absences
            : avertissement ; à 5 absences : convocation administration.
          </p>
        </div>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        <StatCard icon={<History size={20} />} label="Présences" value={String(presentCount)} iconBg="bg-green-100 text-success" />
        <StatCard icon={<History size={20} />} label="Absences" value={String(absentCount)} iconBg="bg-red-100 text-danger" />
        <StatCard icon={<History size={20} />} label="Total séances" value={String(myPresences.length)} />
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <Card>
          <h2 className="font-bold text-neutral-800 mb-4 flex items-center gap-2">
            <History size={18} className="text-primary-400" />
            {t.presence.historique}
          </h2>
          <DataTable
            columns={[
              {
                key: 'timestamp',
                header: 'Date',
                render: (r) =>
                  new Date(r.timestamp).toLocaleDateString('fr-FR', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  }),
              },
              {
                key: 'moduleName',
                header: 'Module',
                render: (r) => r.moduleName ?? r.sessionId,
              },
              {
                key: 'method',
                header: 'Mode',
                render: (r) => (
                  <span className="text-xs text-neutral-600">{methodLabel[r.method] ?? r.method}</span>
                ),
              },
              {
                key: 'status',
                header: 'Statut',
                render: (r) => (
                  <Badge variant={r.status === 'présent' ? 'success' : 'danger'}>
                    {r.status === 'présent' ? t.status.present : t.status.absent}
                  </Badge>
                ),
              },
            ]}
            data={myPresences}
            emptyMessage="Aucune activité de présence enregistrée"
            actions={(r) =>
              r.status === 'absent' ? (
                <Button size="sm" variant="ghost" onClick={() => openJustification(r)}>
                  <Upload size={14} className="mr-1" />
                  Justificatif
                </Button>
              ) : null
            }
          />
        </Card>
      )}

      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Justificatif d'absence">
        <p className="text-sm text-neutral-600 mb-3">
          Module : {selectedPresence?.moduleName ?? '—'}
        </p>
        <label className="block border-2 border-dashed border-neutral-200 rounded-xl p-8 text-center cursor-pointer hover:bg-neutral-50">
          <input
            type="file"
            className="hidden"
            accept="image/*,.pdf"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <Upload className="mx-auto text-neutral-400 mb-2" size={28} />
          <span className="text-sm text-neutral-500">
            {file ? file.name : 'PDF ou image — clic pour choisir'}
          </span>
        </label>
        <textarea
          className="w-full mt-4 p-3 border rounded-lg text-sm"
          rows={3}
          placeholder="Commentaire (optionnel)…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <Button className="w-full mt-4" onClick={handleSubmitJustification} disabled={submitting}>
          {submitting ? 'Envoi…' : 'Envoyer au gestionnaire'}
        </Button>
      </Modal>
    </div>
  );
}
