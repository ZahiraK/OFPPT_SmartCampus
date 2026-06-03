import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/shared/StatCard';
import { Users, GraduationCap, UserX, Calendar } from 'lucide-react';

const data = [
  { filiere: 'Dev Web', stagiaires: 36 },
  { filiere: 'Data/IA', stagiaires: 28 },
];

export function ChefPoleDashboard() {
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-neutral-800">Tableau de bord — Chef de Pôle</h1>
      <p className="text-sm text-neutral-500">Pôle Digital / AI</p>
      <Link to="/chefpole/edt">
        <Button variant="secondary" size="sm" className="mt-2">
          <Calendar size={16} className="mr-1" />
          Gestion des emplois du temps
        </Button>
      </Link>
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
            <Bar dataKey="stagiaires" fill="#2BAABC" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
