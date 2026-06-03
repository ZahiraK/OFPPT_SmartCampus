import { Link } from 'react-router-dom';
import { Users, UserX, Upload, Camera } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/shared/StatCard';
import { Spinner } from '@/components/ui/Spinner';
import { useAuthStore } from '@/store/authStore';
import { fetchTodaySessionsForFormateur } from '@/services/sessionService';
import { formatSessionEdtSlot } from '@/lib/edtSessions';
import { useEffect, useState } from 'react';
import type { Session } from '@/types';

export function FormateurDashboard() {
  const user = useAuthStore((s) => s.user);
  const [today, setToday] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      if (!user) return;
      setToday(await fetchTodaySessionsForFormateur(user.uid, user.email));
      setLoading(false);
    })();
  }, [user]);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-neutral-800">Tableau de bord formateur</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={<Users size={22} />} label="Séances aujourd'hui" value={String(today.length)} />
        <StatCard icon={<UserX size={22} />} label="Présence / absences" value="Caméra" iconBg="bg-red-100 text-danger" />
        <StatCard icon={<Upload size={22} />} label="Ressources" value="Cours" iconBg="bg-amber-100 text-warning" />
      </div>

      <div>
        <h2 className="font-bold text-neutral-800 mb-3">Séances du jour — emploi du temps</h2>
        <p className="text-sm text-neutral-500 mb-4">
          Choisissez une séance pour ouvrir la <strong>caméra</strong> et marquer les présences de cette classe.
        </p>
        <div className="space-y-3">
          {today.length === 0 ? (
            <Card>
              <p className="text-sm text-neutral-500">Aucune séance prévue aujourd&apos;hui.</p>
            </Card>
          ) : (
            today.map((s) => (
              <Card key={s.id}>
                <div className="flex flex-wrap justify-between items-start gap-3">
                  <div>
                    <p className="font-bold">{s.moduleName}</p>
                    <p className="text-sm text-neutral-500">
                      {s.groupeId} · {s.salle}
                    </p>
                    <p className="text-xs text-neutral-400 mt-1">
                      {formatSessionEdtSlot(s)} · {s.type}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Badge variant="info">{s.type}</Badge>
                    <Link
                      to={`/formateur/presence?sessionId=${s.id}`}
                      className="inline-flex items-center justify-center h-8 px-3 text-sm font-medium rounded-lg bg-primary-400 text-white hover:bg-primary-500"
                    >
                      <Camera size={16} className="mr-1" />
                      Ouvrir caméra
                    </Link>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
