import { Users, UserX, Upload } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { StatCard } from '@/components/shared/StatCard';
import { Spinner } from '@/components/ui/Spinner';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import type { Session } from '@/types';

export function FormateurDashboard() {
  const { data: sessions, loading } = useCollection<Session>(COLLECTIONS.sessions);
  const today = sessions.filter((s) => new Date(s.dateTime).toDateString() === new Date().toDateString());

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-neutral-800">Tableau de bord formateur</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={<Users size={22} />} label="Stagiaires" value="24" />
        <StatCard icon={<UserX size={22} />} label="Absences aujourd'hui" value="3" iconBg="bg-red-100 text-danger" />
        <StatCard icon={<Upload size={22} />} label="Ressources uploadées" value="12" iconBg="bg-amber-100 text-warning" />
      </div>
      <div>
        <h2 className="font-bold text-neutral-800 mb-3">Séances du jour</h2>
        <div className="space-y-3">
          {today.map((s) => (
            <Card key={s.id}>
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold">{s.moduleName}</p>
                  <p className="text-sm text-neutral-500">{s.groupeId} · {s.salle}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-primary-400">
                    {new Date(s.dateTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  <Badge variant="info">{s.type}</Badge>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
