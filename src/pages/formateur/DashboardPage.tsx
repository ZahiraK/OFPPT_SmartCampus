import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { Users, UserX, Upload, LayoutGrid, TrendingUp, ScanFace, ListChecks } from 'lucide-react';

import { cn } from '@/lib/utils';

import { Card } from '@/components/ui/Card';

import { Badge } from '@/components/ui/Badge';

import { StatCard } from '@/components/shared/StatCard';

import { Spinner } from '@/components/ui/Spinner';

import { GroupeRectCard } from '@/components/formateur/GroupeRectCard';

import { ensureFormateurDemoAssignment } from '@/lib/chefPoleAssignments';
import { getFormateurClasses, getFormateurGeneralStats } from '@/lib/formateurClasses';

import { formatSessionEdtSlot } from '@/lib/edtSessions';

import { fetchTodaySessionsForFormateur } from '@/services/sessionService';

import { useAuth } from '@/hooks/useAuth';

import { t } from '@/lib/i18n';

import type { Session } from '@/types';



export function FormateurDashboard() {

  const { user } = useAuth();

  const formateurId = user?.uid;

  useEffect(() => {
    if (formateurId) ensureFormateurDemoAssignment(formateurId, user?.email);
  }, [formateurId, user?.email]);

  const classes = getFormateurClasses(formateurId, user?.email);

  const stats = getFormateurGeneralStats(formateurId, user?.email);

  const [today, setToday] = useState<Session[]>([]);

  const [loadingToday, setLoadingToday] = useState(true);



  useEffect(() => {

    (async () => {

      if (!user) {

        setLoadingToday(false);

        return;

      }

      setToday(

        await fetchTodaySessionsForFormateur(

          user.uid,

          user.email,

          user.displayName

        )

      );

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

        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">

          <div>

            <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide">

              {t.formateur.myClasses}

            </h2>

            <p className="text-xs text-neutral-500 mt-1">

              Cliquez sur un groupe pour ouvrir la classe ou publier un cours / TP / annonce.

            </p>

          </div>

          <Link

            to="/formateur/upload"

            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-500 hover:text-primary-600"

          >

            <Upload size={16} />

            {t.nav.uploadCours}

          </Link>

        </div>

        {classes.length === 0 ? (

          <Card>

            <p className="text-sm text-neutral-500">

              Aucun groupe affecté. Le chef de pôle peut vous assigner des classes dans Affectations.

            </p>

          </Card>

        ) : (

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

            {classes.map((cls) => (

              <GroupeRectCard key={cls.id} classroom={cls} />

            ))}

          </div>

        )}

      </section>



      <section>

        <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-4">

          Séances du jour — emploi du temps

        </h2>

        <p className="text-sm text-neutral-500 mb-4">

          Choisissez une séance pour la présence : <strong>présentiel</strong> (scan) ou{' '}

          <strong>en ligne</strong> (liste).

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

                      {s.groupeName ?? s.groupeId} · {s.salle}

                    </p>

                    <p className="text-xs text-neutral-400 mt-1">

                      {formatSessionEdtSlot(s)} · {s.type}

                    </p>

                  </div>

                  <div className="flex flex-col items-end gap-2">

                    <Badge variant="info">{s.type}</Badge>

                    <div className="flex flex-wrap gap-2 justify-end">

                      <Link

                        to={`/formateur/presence?sessionId=${s.id}&mode=presentiel`}

                        className={cn(

                          'inline-flex items-center justify-center h-8 px-3 text-sm font-medium rounded-lg gap-1.5',

                          'bg-primary-400 text-white hover:bg-primary-500'

                        )}

                      >

                        <ScanFace size={16} />

                        {t.presence.presentiel}

                      </Link>

                      <Link

                        to={`/formateur/presence?sessionId=${s.id}&mode=enligne`}

                        className={cn(

                          'inline-flex items-center justify-center h-8 px-3 text-sm font-medium rounded-lg gap-1.5',

                          'border border-primary-400 text-primary-400 hover:bg-primary-50'

                        )}

                      >

                        <ListChecks size={16} />

                        {t.presence.enLigne}

                      </Link>

                    </div>

                  </div>

                </div>

              </Card>

            ))}

          </div>

        )}

      </section>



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

    </div>

  );

}

