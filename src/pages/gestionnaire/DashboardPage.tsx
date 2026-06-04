import { Link } from 'react-router-dom';
import { MapPin, Calendar, Building2, FileText } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/shared/StatCard';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { countPendingAttestationDemandes } from '@/lib/demandesService';
import type { Terrain } from '@/types';

export function GestionnaireDashboard() {
  const { data: terrains } = useCollection<Terrain>(COLLECTIONS.terrains);
  const pendingAttestations = countPendingAttestationDemandes();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-neutral-800">Tableau de bord gestionnaire</h1>
      <Link to="/gestionnaire/demandes">
        <Button variant="secondary" size="sm">
          <FileText size={16} className="mr-1" />
          Demandes d&apos;attestation
          {pendingAttestations > 0 && ` (${pendingAttestations} en attente)`}
        </Button>
      </Link>
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard icon={<Building2 size={22} />} label="Terrains" value={String(terrains.length)} />
        <StatCard icon={<Calendar size={22} />} label="Réservations (jour)" value="5" iconBg="bg-amber-100 text-warning" />
        <StatCard icon={<MapPin size={22} />} label="Disponibles" value={String(terrains.filter((t) => t.available).length)} />
      </div>
      <Card>
        <h3 className="font-bold mb-3">Réservations du jour</h3>
        <ul className="text-sm space-y-2 text-neutral-600">
          <li>08:00 — Terrain Football — Groupe Digital 1</li>
          <li>14:00 — Terrain Basket — Groupe Gestion 2</li>
          <li>16:00 — Salle Polyvalente — Événement CMC</li>
        </ul>
      </Card>
    </div>
  );
}
