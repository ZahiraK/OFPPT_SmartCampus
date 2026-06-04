import { Link } from 'react-router-dom';
import { MapPin, Calendar, Building2, FileText, ClipboardCheck, UserX } from 'lucide-react';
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

      <div className="flex flex-wrap gap-2">
        <Link to="/gestionnaire/demandes">
          <Button variant="secondary" size="sm">
            <FileText size={16} className="mr-1" />
            Demandes d&apos;attestation
            {pendingAttestations > 0 && ` (${pendingAttestations} en attente)`}
          </Button>
        </Link>
      </div>

      <Card className="!bg-primary-50 border border-primary-100">
        <h3 className="font-bold text-neutral-800 mb-2">Pôle Digital — absences & présences</h3>
        <p className="text-sm text-neutral-600 mb-4">
          Consultez l&apos;historique par semaine, classe et séance. Validez les justificatifs des
          stagiaires absents.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/gestionnaire/absences"
            className="inline-flex items-center justify-center h-10 px-4 text-sm font-medium rounded-lg bg-primary-400 text-white hover:bg-primary-500"
          >
            <ClipboardCheck size={16} className="mr-2" />
            Historique absences
          </Link>
          <Link
            to="/gestionnaire/justifications"
            className="inline-flex items-center justify-center h-10 px-4 text-sm font-medium rounded-lg border border-primary-400 text-primary-400 hover:bg-primary-50"
          >
            <UserX size={16} className="mr-2" />
            Justificatifs en attente
          </Link>
        </div>
      </Card>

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
