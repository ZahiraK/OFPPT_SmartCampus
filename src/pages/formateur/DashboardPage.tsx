import { Link } from 'react-router-dom';
import { Users, UserX, Upload, LayoutGrid, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/shared/StatCard';
import { GroupeRectCard } from '@/components/formateur/GroupeRectCard';
import { getFormateurClasses, getFormateurGeneralStats } from '@/lib/formateurClasses';
import { useAuth } from '@/hooks/useAuth';
import { t } from '@/lib/i18n';

export function FormateurDashboard() {
  const { user } = useAuth();
  const formateurId = user?.uid;
  const classes = getFormateurClasses(formateurId);
  const stats = getFormateurGeneralStats(formateurId);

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
