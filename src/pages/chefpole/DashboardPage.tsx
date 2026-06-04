import { useMemo, useState, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import {
  Calendar,
  CheckCircle2,
  UserCog,
  GraduationCap,
  Users,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/shared/StatCard';
import { useAuth } from '@/hooks/useAuth';
import { getUpcomingWeekStartFromSunday } from '@/lib/chefEdtReminder';
import { getChefPoleEdtDashboardStats } from '@/lib/edtDashboardStats';
import { getEdtWeekSummary } from '@/lib/edtScheduleService';
import {
  ensureDefaultPoleAssignments,
  getChefPoleAssignmentStats,
} from '@/lib/chefPoleAssignments';
import { DIGITAL_POLE_LABEL } from '@/lib/edtCatalog';
import { getWeekRange } from '@/lib/utils';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

import { useThemeChartColors } from '@/hooks/useEstablishmentId';

function QuickActionCard({
  to,
  title,
  description,
  icon: Icon,
  accent,
}: {
  to: string;
  title: string;
  description: string;
  icon: React.ElementType;
  accent: 'primary' | 'violet';
}) {
  const styles =
    accent === 'violet'
      ? 'from-violet-500/10 to-white border-violet-100 hover:border-violet-200'
      : 'from-primary-50/80 to-white border-primary-100 hover:border-primary-200';

  return (
    <Link
      to={to}
      className={cn(
        'block rounded-xl border bg-gradient-to-br p-5 shadow-card transition-colors group',
        styles
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={cn(
            'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
            accent === 'violet' ? 'bg-violet-100 text-violet-600' : 'bg-primary-100 text-primary-500'
          )}
        >
          <Icon size={22} />
        </div>
        <ArrowRight
          size={18}
          className="text-neutral-300 group-hover:text-primary-400 transition-colors mt-1"
        />
      </div>
      <h3 className="font-bold text-neutral-800 mt-4">{title}</h3>
      <p className="text-sm text-neutral-500 mt-1">{description}</p>
    </Link>
  );
}

export function ChefPoleDashboard() {
  const { user } = useAuth();
  const { primary } = useThemeChartColors();
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    ensureDefaultPoleAssignments();
  }, []);

  useEffect(() => {
    const handlers = ['cmc-edt-updated', 'cmc-pole-groupes-updated', 'cmc-pole-assignments-updated'];
    const onRefresh = () => refresh();
    handlers.forEach((e) => window.addEventListener(e, onRefresh));
    return () => handlers.forEach((e) => window.removeEventListener(e, onRefresh));
  }, [refresh]);

  const stats = useMemo(() => {
    void tick;
    return getChefPoleEdtDashboardStats();
  }, [tick]);

  const assignStats = useMemo(() => {
    void tick;
    return getChefPoleAssignmentStats();
  }, [tick]);

  const weekLabel = useMemo(() => {
    const { label } = getWeekRange(new Date(`${stats.weekStart}T12:00:00`));
    return label;
  }, [stats.weekStart]);

  const isSunday = new Date().getDay() === 0;
  const upcomingSundayReminder = useMemo(() => {
    if (!isSunday) return null;
    const ws = getUpcomingWeekStartFromSunday();
    const label = getWeekRange(new Date(`${ws}T12:00:00`)).label;
    const summary = getEdtWeekSummary(ws, stats.classCount);
    return { label, needsAction: !summary.isWeekComplete };
  }, [isSunday, stats.classCount, tick]);

  const chartData = stats.filiereChart.map((f) => ({
    filiere: f.code,
    classes: f.classes,
    edtPubliés: f.publishedEdt,
  }));

  const { summary } = stats;
  const displayName = user?.displayName?.split(' ')[0] ?? 'Chef';

  return (
    <div className="space-y-8">
      <header className="rounded-2xl bg-gradient-to-r from-primary-500 to-primary-400 text-white p-6 shadow-card">
        <p className="text-white/80 text-sm">{DIGITAL_POLE_LABEL}</p>
        <h1 className="text-2xl font-bold mt-1">
          {t.common.welcome}, {displayName}
        </h1>
        <p className="text-white/90 text-sm mt-2 max-w-xl">
          Pilotez les emplois du temps et les affectations formateurs pour les filières ID, DEV et
          DD.
        </p>
      </header>

      <div className="grid sm:grid-cols-2 gap-4">
        <QuickActionCard
          to="/chefpole/edt"
          title={t.nav.edtGestion}
          description={`Semaine ${weekLabel} · ${summary.publishedCount}/${summary.totalGroupes} publiés`}
          icon={Calendar}
          accent="primary"
        />
        <QuickActionCard
          to="/chefpole/affectations"
          title={t.nav.affectations}
          description={`${assignStats.assignedClassCount}/${assignStats.classCount} classes affectées · ${assignStats.formateursWithClass} formateur(s) actifs`}
          icon={UserCog}
          accent="violet"
        />
      </div>

      {upcomingSundayReminder?.needsAction && (
        <Card className="!p-4 border-amber-200 bg-amber-50">
          <div className="flex gap-3">
            <AlertCircle className="text-amber-600 shrink-0" size={22} />
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-900">Rappel du dimanche</p>
              <p className="text-sm text-amber-800 mt-1">
                Importez et publiez les EDT pour la semaine à venir ({upcomingSundayReminder.label}
                ).
              </p>
              <Link to="/chefpole/edt" className="inline-block mt-3">
                <Button size="sm">Ouvrir la gestion EDT</Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="!p-4 border-primary-100">
          <div className="flex flex-wrap items-center gap-3">
            {summary.isWeekComplete ? (
              <CheckCircle2 className="text-success" size={22} />
            ) : (
              <Calendar className="text-primary-500" size={22} />
            )}
            <div className="flex-1 min-w-[180px]">
              <p className="font-semibold text-neutral-800">EDT — {weekLabel}</p>
              <p className="text-sm text-neutral-600 mt-0.5">
                {summary.publishedCount}/{summary.totalGroupes} publiés
                {summary.draftCount > 0 && ` · ${summary.draftCount} brouillon(s)`}
                {summary.missingCount > 0 && ` · ${summary.missingCount} sans fichier`}
              </p>
            </div>
            {!summary.isWeekComplete && (
              <Link to="/chefpole/edt">
                <Button size="sm" variant="secondary">
                  Compléter
                </Button>
              </Link>
            )}
          </div>
        </Card>

        <Card className="!p-4 border-violet-100">
          <div className="flex flex-wrap items-center gap-3">
            <UserCog className="text-violet-500" size={22} />
            <div className="flex-1 min-w-[180px]">
              <p className="font-semibold text-neutral-800">Affectations</p>
              <p className="text-sm text-neutral-600 mt-0.5">
                {assignStats.unassignedClassCount > 0
                  ? `${assignStats.unassignedClassCount} classe(s) sans formateur`
                  : 'Toutes les classes sont couvertes'}
                {assignStats.formateursWithoutClass > 0 &&
                  ` · ${assignStats.formateursWithoutClass} formateur(s) sans classe`}
              </p>
            </div>
            <Link to="/chefpole/affectations">
              <Button size="sm" variant="secondary">
                Gérer
              </Button>
            </Link>
          </div>
          <div className="mt-4 space-y-2">
            {assignStats.byFiliere.map((f) => (
              <div key={f.code} className="flex items-center gap-2 text-xs">
                <span className="w-8 font-bold text-neutral-500">{f.code}</span>
                <div className="flex-1 h-2 rounded-full bg-neutral-100 overflow-hidden">
                  <div
                    className="h-full bg-violet-400 rounded-full transition-all"
                    style={{
                      width: f.total ? `${(f.assigned / f.total) * 100}%` : '0%',
                    }}
                  />
                </div>
                <span className="text-neutral-500 w-10 text-right">
                  {f.assigned}/{f.total}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Users size={22} />} label="Stagiaires (estim.)" value={String(stats.stagiaireCount)} />
        <StatCard icon={<GraduationCap size={22} />} label="Filières" value={String(stats.filiereCount)} />
        <StatCard icon={<Calendar size={22} />} label="Classes" value={String(stats.classCount)} />
        <StatCard
          icon={<UserCog size={22} />}
          label="Classes affectées"
          value={`${assignStats.assignedClassCount}/${assignStats.classCount}`}
          iconBg="bg-violet-100 text-violet-600"
        />
      </div>

      <Card>
        <h3 className="font-bold mb-1">Classes et EDT publiés par filière</h3>
        <p className="text-xs text-neutral-500 mb-4">Semaine en cours</p>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData}>
            <XAxis dataKey="filiere" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Bar dataKey="classes" name="Classes" fill="#94a3b8" radius={[6, 6, 0, 0]} />
            <Bar dataKey="edtPubliés" name="EDT publiés" fill={primary} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
