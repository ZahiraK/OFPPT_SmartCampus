import { Link, useParams, Navigate } from 'react-router-dom';
import { Users, UserX, Upload, Calendar, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PageBackButton } from '@/components/shared/PageBackButton';
import { StatCard } from '@/components/shared/StatCard';
import { DataTable } from '@/components/shared/DataTable';
import { Avatar } from '@/components/ui/Avatar';
import { getFormateurClassById } from '@/lib/formateurClasses';
import { useAuth } from '@/hooks/useAuth';
import { t } from '@/lib/i18n';

export function ClassDashboardPage() {
  const { classId } = useParams<{ classId: string }>();
  const { user } = useAuth();
  const classroom = classId ? getFormateurClassById(classId, user?.uid) : undefined;

  if (!classroom) {
    return <Navigate to="/formateur/dashboard" replace />;
  }

  return (
    <div className="space-y-6">
      <PageBackButton fallbackTo="/formateur/dashboard" label={t.formateur.backToClasses} />

      <div
        className="rounded-xl overflow-hidden text-white p-6 shadow-card"
        style={{ backgroundColor: classroom.color }}
      >
        <p className="text-white/80 text-xs font-medium uppercase tracking-wider">{classroom.filiere}</p>
        <h1 className="text-3xl font-extrabold mt-1">{classroom.code}</h1>
        <p className="text-white/95 text-lg mt-2 font-medium">{classroom.title}</p>
        {classroom.nextSession && (
          <p className="text-white/80 text-sm mt-3 flex items-center gap-2">
            <Calendar size={16} />
            {classroom.nextSession}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Users size={22} />}
          label="Stagiaires"
          value={String(classroom.stagiaireCount)}
        />
        <StatCard
          icon={<TrendingUp size={22} />}
          label="Taux de présence"
          value={`${classroom.presenceRate}%`}
          iconBg="bg-green-100 text-success"
        />
        <StatCard
          icon={<UserX size={22} />}
          label="Absences (semaine)"
          value={String(classroom.absencesWeek)}
          iconBg="bg-red-100 text-danger"
        />
        <StatCard
          icon={<Upload size={22} />}
          label="Ressources"
          value={String(classroom.resourcesCount)}
          iconBg="bg-amber-100 text-warning"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Link to="/formateur/presence">
          <Button size="sm">{t.nav.presenceSession}</Button>
        </Link>
        <Link to="/formateur/notes">
          <Button size="sm" variant="secondary">{t.nav.notes}</Button>
        </Link>
        <Link to={`/formateur/upload?class=${classroom.id}`}>
          <Button size="sm" variant="secondary">{t.nav.uploadCours}</Button>
        </Link>
        <Link to="/formateur/absences">
          <Button size="sm" variant="ghost">{t.nav.absences}</Button>
        </Link>
      </div>

      <Card>
        <h2 className="text-lg font-bold text-neutral-800 mb-4 flex items-center gap-2">
          <Users size={20} className="text-primary-400" />
          {t.formateur.classStagiaires} ({classroom.stagiaires.length} affichés)
        </h2>
        <DataTable
          columns={[
            {
              key: 'name',
              header: 'Stagiaire',
              render: (r) => (
                <div className="flex items-center gap-2">
                  <Avatar name={r.name} size={32} />
                  <div>
                    <p className="font-medium text-neutral-800">{r.name}</p>
                    <p className="text-xs text-neutral-400">{r.email}</p>
                  </div>
                </div>
              ),
            },
            {
              key: 'presentRate',
              header: 'Présence',
              render: (r) => `${r.presentRate}%`,
            },
            { key: 'absences', header: 'Absences' },
            {
              key: 'lastPresence',
              header: 'Dernière séance',
              render: (r) => (
                <Badge variant={r.lastPresence === 'présent' ? 'success' : 'danger'}>
                  {r.lastPresence}
                </Badge>
              ),
            },
          ]}
          data={classroom.stagiaires}
          striped
        />
      </Card>
    </div>
  );
}
