import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/shared/StatCard';
import { Users, GraduationCap, UserX } from 'lucide-react';

import { useThemeChartColors } from '@/hooks/useEstablishmentId';

const data = [
  { filiere: 'Dev Web', stagiaires: 36 },
  { filiere: 'Data/IA', stagiaires: 28 },
];

export function ChefPoleDashboard() {
  const { primary } = useThemeChartColors();
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-neutral-800">Tableau de bord — Chef de Pôle</h1>
      <p className="text-sm text-neutral-500">Pôle Digital / AI</p>
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard icon={<Users size={22} />} label="Stagiaires" value="64" />
        <StatCard icon={<GraduationCap size={22} />} label="Filières" value="2" />
        <StatCard icon={<UserX size={22} />} label="Absences (semaine)" value="7" iconBg="bg-red-100 text-danger" />
      </div>
      <Card>
        <h3 className="font-bold mb-4">Effectifs par filière</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data}>
            <XAxis dataKey="filiere" tick={{ fontSize: 11 }} />
            <YAxis />
            <Tooltip />
            <Bar dataKey="stagiaires" fill={primary} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
