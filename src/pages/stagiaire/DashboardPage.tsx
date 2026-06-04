import { Link } from 'react-router-dom';
import { Calendar, ClipboardCheck, GraduationCap, FileText, MapPin, PartyPopper, Search } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StatCard } from '@/components/shared/StatCard';
import { Spinner } from '@/components/ui/Spinner';
import { useAuthStore } from '@/store/authStore';
import { useCollection } from '@/hooks/useFirestore';
import { useStagiaireGrades } from '@/hooks/useStagiaireGrades';
import { COLLECTIONS, DEMO_GROUPE_ID } from '@/lib/constants';
import { filterGradesByAnnee, getStagiaireAnneeCourante } from '@/lib/academicYear';
import { computeOverallAverage, hasUnreadGrades } from '@/lib/stagiaireGrades';
import { filterUpcomingEvenements } from '@/lib/evenements';
import { formatDate } from '@/lib/utils';
import { t } from '@/lib/i18n';
import { EvenementCard } from '@/components/stagiaire/evenements/EvenementCard';
import type { Evenement, Session } from '@/types';

export function StagiaireDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data: sessions, loading } = useCollection<Session>(COLLECTIONS.sessions);
  const { data: allEvents } = useCollection<Evenement>(COLLECTIONS.evenements);
  const upcomingEvents = filterUpcomingEvenements(allEvents, {
    poleId: user?.poleId,
  }).slice(0, 3);
  const { data: grades } = useStagiaireGrades();
  const anneeCourante = getStagiaireAnneeCourante(user);
  const gradesAnnee = filterGradesByAnnee(grades, anneeCourante);
  const { average } = computeOverallAverage(gradesAnnee);
  const notesAvg = average === '—' ? average : `${average}/20`;
  const notesUnread = hasUnreadGrades(gradesAnnee);

  const groupeId = user?.groupeId ?? DEMO_GROUPE_ID;
  const todaySessions = sessions.filter((s) => {
    const d = new Date(s.dateTime);
    const n = new Date();
    return d.toDateString() === n.toDateString() && s.groupeId === groupeId;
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
        <Link to="/stagiaire/notes" className="block relative">
          <StatCard icon={<GraduationCap size={22} />} label="Notes moyenne" value={notesAvg} iconBg="bg-green-100 text-success" />
          {notesUnread && (
            <span className="absolute top-3 right-3 w-2.5 h-2.5 rounded-full bg-danger ring-2 ring-white" />
          )}
        </Link>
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
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-neutral-800">Événements à venir</h2>
          {upcomingEvents.length > 0 && (
            <Link
              to="/stagiaire/evenements"
              className="text-sm font-medium text-primary-500 hover:underline"
            >
              Tout voir
            </Link>
          )}
        </div>
        {upcomingEvents.length === 0 ? (
          <Card className="text-sm text-neutral-500 py-6 text-center">
            Aucun événement CMC programmé pour le moment.
          </Card>
        ) : (
          <div className="space-y-3">
            {upcomingEvents.map((e) => (
              <Link key={e.id} to="/stagiaire/evenements" className="block">
                <EvenementCard event={e} compact />
              </Link>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-lg font-bold text-neutral-800 mb-3">Actions rapides</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Link to="/stagiaire/presence"><Button variant="secondary" className="w-full"><ClipboardCheck size={16} className="mr-2" />Ma présence</Button></Link>
          <Link to="/stagiaire/demandes"><Button variant="secondary" className="w-full"><FileText size={16} className="mr-2" />Nouvelle demande</Button></Link>
          <Link to="/stagiaire/terrain"><Button variant="secondary" className="w-full"><MapPin size={16} className="mr-2" />Réserver terrain</Button></Link>
          <Link to="/stagiaire/evenements"><Button variant="secondary" className="w-full"><PartyPopper size={16} className="mr-2" />Événements CMC</Button></Link>
          <Link to="/stagiaire/lost-found"><Button variant="secondary" className="w-full"><Search size={16} className="mr-2" />Objets trouvés</Button></Link>
        </div>
      </div>
    </div>
  );
}
