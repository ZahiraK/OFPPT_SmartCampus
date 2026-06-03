import { useState } from 'react';
import { History, Info } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { StatCard } from '@/components/shared/StatCard';
import { DataTable } from '@/components/shared/DataTable';
import { useCollection } from '@/hooks/useFirestore';
import { useAuthStore } from '@/store/authStore';
import { COLLECTIONS } from '@/lib/constants';
import { t } from '@/lib/i18n';
import { PageBackButton } from '@/components/shared/PageBackButton';
import type { Presence } from '@/types';

const methodLabel: Record<Presence['method'], string> = {
  facial: 'Présentiel (scan)',
  code: 'En ligne',
  manual: 'En ligne / manuel',
};

export function PresencePage() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const { data: allPresences, loading } = useCollection<Presence>(COLLECTIONS.presences);

  const myPresences = allPresences.filter((p) => p.stagiaireId === (user?.uid ?? 'stag-001'));
  const presentCount = myPresences.filter((p) => p.status === 'présent').length;
  const absentCount = myPresences.filter((p) => p.status === 'absent').length;

  return (
    <div>
      <PageBackButton fallbackTo="/stagiaire/dashboard" />
      <h1 className="text-xl font-bold text-neutral-800 mb-2">Présence</h1>
      <p className="text-sm text-neutral-500 mb-4">{t.presence.myActivities}</p>

      <Card className="mb-6 !bg-primary-50 border border-primary-100">
        <div className="flex gap-3">
          <Info className="text-primary-500 shrink-0 mt-0.5" size={20} />
          <p className="text-sm text-neutral-700 leading-relaxed">{t.presence.stagiaireInfo}</p>
        </div>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        <StatCard
          icon={<History size={20} />}
          label="Présences"
          value={String(presentCount)}
          iconBg="bg-green-100 text-success"
        />
        <StatCard
          icon={<History size={20} />}
          label="Absences"
          value={String(absentCount)}
          iconBg="bg-red-100 text-danger"
        />
        <StatCard
          icon={<History size={20} />}
          label="Total séances"
          value={String(myPresences.length)}
          iconBg="bg-primary-100 text-primary-500"
        />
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
                  <span className="text-xs text-neutral-600">{methodLabel[r.method]}</span>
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
                <Button size="sm" variant="ghost" onClick={() => setUploadOpen(true)}>
                  Justificatif
                </Button>
              ) : null
            }
          />
        </Card>
      )}

      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload justificatif">
        <div className="border-2 border-dashed border-neutral-200 rounded-xl p-8 text-center text-neutral-400 text-sm">
          Glissez votre fichier ici
        </div>
        <textarea className="w-full mt-4 p-3 border rounded-lg text-sm" rows={3} placeholder="Note..." />
        <Button className="w-full mt-4" onClick={() => setUploadOpen(false)}>
          {t.common.submit}
        </Button>
      </Modal>
    </div>
  );
}
