import { Link } from 'react-router-dom';
import { Calendar, ClipboardCheck, GraduationCap, FileText, MapPin, Search } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StatCard } from '@/components/shared/StatCard';
import { Spinner } from '@/components/ui/Spinner';
import { useAuthStore } from '@/store/authStore';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { t } from '@/lib/i18n';
import type { Session } from '@/types';

export function StagiaireDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data: sessions, loading } = useCollection<Session>(COLLECTIONS.sessions);

  const todaySessions = sessions.filter((s) => {
    const d = new Date(s.dateTime);
    const n = new Date();
    return d.toDateString() === n.toDateString();
  });

  const prenom = user?.displayName?.split(' ')[0] ?? 'Stagiaire';

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-primary-400 to-primary-500 !text-white border-0">
        <h1 className="text-xl font-bold">{t.common.welcome}, {prenom} 👋</h1>
        <p className="text-primary-100 text-sm mt-1">{formatDate(new Date())}</p>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={<ClipboardCheck size={22} />} label="Absences" value="2/20" trend={{ value: '-1 ce mois', up: true }} />
        <StatCard icon={<Calendar size={22} />} label="Sessions aujourd'hui" value={String(todaySessions.length)} iconBg="bg-amber-100 text-warning" />
        <StatCard icon={<GraduationCap size={22} />} label="Notes moyenne" value="15.0/20" iconBg="bg-green-100 text-success" />
      </div>

      <div>
        <h2 className="text-lg font-bold text-neutral-800 mb-3">Planning du jour</h2>
        <div className="flex gap-4 overflow-x-auto pb-2">
          {todaySessions.length === 0 ? (
            <Card className="min-w-[200px] text-neutral-400 text-sm">Aucune séance aujourd'hui</Card>
          ) : (
            todaySessions.map((s) => (
              <Card key={s.id} className="min-w-[240px] shrink-0">
                <p className="text-xs text-neutral-500">
                  {new Date(s.dateTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </p>
                <p className="font-bold text-neutral-800 mt-1">{s.moduleName}</p>
                <p className="text-sm text-neutral-500">{s.formateurName}</p>
                <p className="text-xs text-neutral-400">{s.salle}</p>
                <Badge variant={s.type === 'online' ? 'info' : s.type === 'langues' ? 'warning' : 'info'} className="mt-2">
                  {s.type}
                </Badge>
              </Card>
            ))
          )}
        </div>
      </div>

      <div>
        <h2 className="text-lg font-bold text-neutral-800 mb-3">Actions rapides</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Link to="/stagiaire/presence"><Button variant="secondary" className="w-full"><ClipboardCheck size={16} className="mr-2" />Ma présence</Button></Link>
          <Link to="/stagiaire/demandes"><Button variant="secondary" className="w-full"><FileText size={16} className="mr-2" />Nouvelle demande</Button></Link>
          <Link to="/stagiaire/terrain"><Button variant="secondary" className="w-full"><MapPin size={16} className="mr-2" />Réserver terrain</Button></Link>
          <Link to="/stagiaire/lost-found"><Button variant="secondary" className="w-full"><Search size={16} className="mr-2" />Objets trouvés</Button></Link>
        </div>
      </div>
    </div>
  );
}
