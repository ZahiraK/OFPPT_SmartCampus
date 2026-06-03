import { Users, UserX, FileText, Calendar } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/shared/StatCard';
import { Spinner } from '@/components/ui/Spinner';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';

import { useThemeChartColors } from '@/hooks/useEstablishmentId';

const absencesData = [
  { pole: 'Digital/AI', absences: 12 },
  { pole: 'Pêche', absences: 8 },
  { pole: 'Gestion', absences: 15 },
];

const presenceData = [
  { week: 'S1', rate: 92 },
  { week: 'S2', rate: 88 },
  { week: 'S3', rate: 91 },
  { week: 'S4', rate: 94 },
];

export function AdminDashboard() {
  const { data: activity, loading } = useCollection<{ id: string; text: string; time: Date }>(COLLECTIONS.activity);
  const { primary } = useThemeChartColors();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-neutral-800">Tableau de bord admin</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Users size={22} />} label="Stagiaires" value="180" />
        <StatCard icon={<UserX size={22} />} label="Absences (mois)" value="35" iconBg="bg-red-100 text-danger" />
        <StatCard icon={<FileText size={22} />} label="Demandes ouvertes" value="8" iconBg="bg-amber-100 text-warning" />
        <StatCard icon={<Calendar size={22} />} label="Séances/semaine" value="124" />
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <h3 className="font-bold text-neutral-800 mb-4">Absences par pôle</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={absencesData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e8e8" />
              <XAxis dataKey="pole" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="absences" fill={primary} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card>
          <h3 className="font-bold text-neutral-800 mb-4">Taux de présence hebdo</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={presenceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e8e8" />
              <XAxis dataKey="week" />
              <YAxis domain={[80, 100]} />
              <Tooltip />
              <Line type="monotone" dataKey="rate" stroke={primary} strokeWidth={2} dot={{ fill: primary }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
      <Card>
        <h3 className="font-bold text-neutral-800 mb-4">Activité récente</h3>
        {loading ? <Spinner /> : (
          <ul className="space-y-3">
            {activity.map((a) => (
              <li key={a.id} className="flex justify-between text-sm border-b border-neutral-50 pb-2">
                <span className="text-neutral-700">{a.text}</span>
                <span className="text-neutral-400 text-xs">
                  {a.time ? new Date(a.time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
