import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, UserX, Upload, LayoutGrid, TrendingUp, Camera } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { StatCard } from '@/components/shared/StatCard';
import { Spinner } from '@/components/ui/Spinner';
import { ClassCard } from '@/components/formateur/ClassCard';
import { getFormateurClasses, getFormateurGeneralStats } from '@/lib/formateurClasses';
import { formatSessionEdtSlot } from '@/lib/edtSessions';
import { fetchTodaySessionsForFormateur } from '@/services/sessionService';
import { useAuth } from '@/hooks/useAuth';
import { t } from '@/lib/i18n';
import type { Session } from '@/types';

export function FormateurDashboard() {
  const { user } = useAuth();
  const formateurId = user?.uid;
  const classes = getFormateurClasses(formateurId);
  const stats = getFormateurGeneralStats(formateurId);
  const [today, setToday] = useState<Session[]>([]);
  const [loadingToday, setLoadingToday] = useState(true);

  useEffect(() => {
    (async () => {
      if (!user) {
        setLoadingToday(false);
        return;
      }
      setToday(await fetchTodaySessionsForFormateur(user.uid, user.email));
      setLoadingToday(false);
    })();
  }, [user]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold text-neutral-800">{t.formateur.dashboardTitle}</h1>
        <p className="text-sm text-neutral-500 mt-1">{t.formateur.dashboardSubtitle}</p>
      </div>

      <section>
        <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-4">
          {t.formateur.generalStats}
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<LayoutGrid size={22} />}
            label={t.formateur.myClasses}
            value={String(stats.classCount)}
            iconBg="bg-primary-100 text-primary-500"
          />
          <StatCard
            icon={<Users size={22} />}
            label="Stagiaires (total)"
            value={String(stats.totalStagiaires)}
          />
          <StatCard
            icon={<TrendingUp size={22} />}
            label="Taux présence moyen"
            value={`${stats.avgPresence}%`}
            iconBg="bg-green-100 text-success"
          />
          <StatCard
            icon={<UserX size={22} />}
            label="Absences (semaine)"
            value={String(stats.totalAbsences)}
            iconBg="bg-red-100 text-danger"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <Card className="!py-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
              <Upload className="text-warning" size={22} />
            </div>
            <div>
              <p className="text-2xl font-bold text-neutral-800">{stats.totalResources}</p>
              <p className="text-sm text-neutral-500">Ressources publiées (toutes classes)</p>
            </div>
          </Card>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-4">
          Séances du jour — emploi du temps
        </h2>
        <p className="text-sm text-neutral-500 mb-4">
          Choisissez une séance pour ouvrir la <strong>caméra</strong> et marquer les présences.
        </p>
        {loadingToday ? (
          <Spinner />
        ) : today.length === 0 ? (
          <Card>
            <p className="text-sm text-neutral-500">Aucune séance prévue aujourd&apos;hui.</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {today.map((s) => (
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
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-4">
          {t.formateur.myClasses}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {classes.map((cls) => (
            <ClassCard key={cls.id} classroom={cls} />
          ))}
        </div>
      </section>
    </div>
  );
}
