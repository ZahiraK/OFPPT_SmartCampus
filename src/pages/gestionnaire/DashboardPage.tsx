import { Link } from 'react-router-dom';
import { Calendar, ClipboardCheck, FileText, UserCog, UserX } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/shared/StatCard';
import { useCollection } from '@/hooks/useFirestore';
import { useEstablishmentId } from '@/hooks/useEstablishmentId';
import { COLLECTIONS } from '@/lib/constants';
import { countPendingAttestationDemandes } from '@/lib/demandesService';
import { getEdtManagerDashboardStats } from '@/lib/edtDashboardStats';
import type { Terrain } from '@/types';

export function GestionnaireDashboard() {
  const establishmentId = useEstablishmentId();
  const { data: terrains } = useCollection<Terrain>(COLLECTIONS.terrains);
  const pendingAttestations = countPendingAttestationDemandes();
  const edtStats =
    establishmentId === 'ofppt' ? getEdtManagerDashboardStats('ofppt') : null;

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
        {establishmentId === 'ofppt' && (
          <>
            <Link to="/gestionnaire/edt">
              <Button variant="secondary" size="sm">
                <Calendar size={16} className="mr-1" />
                Emplois du temps
              </Button>
            </Link>
            <Link to="/gestionnaire/affectations">
              <Button variant="secondary" size="sm">
                <UserCog size={16} className="mr-1" />
                Affectations
              </Button>
            </Link>
          </>
        )}
      </div>

      {establishmentId === 'ofppt' && edtStats && (
        <Card className="!bg-primary-50 border border-primary-100">
          <h3 className="font-bold text-neutral-800 mb-2">Emplois du temps — centre OFPPT</h3>
          <p className="text-sm text-neutral-600 mb-3">
            {edtStats.summary.publishedCount} publié(s) · {edtStats.summary.draftCount} brouillon(s)
            · {edtStats.summary.missingCount} classe(s) sans EDT cette semaine
          </p>
          <Link
            to="/gestionnaire/edt"
            className="inline-flex items-center justify-center h-10 px-4 text-sm font-medium rounded-lg bg-primary-400 text-white hover:bg-primary-500"
          >
            <Calendar size={16} className="mr-2" />
            Gérer les EDT
          </Link>
        </Card>
      )}

      <Card className="!bg-primary-50 border border-primary-100">
        <h3 className="font-bold text-neutral-800 mb-2">Absences & présences</h3>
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

      {establishmentId === 'cmc' && (
        <>
          <div className="grid sm:grid-cols-3 gap-4">
            <StatCard icon={<FileText size={22} />} label="Terrains" value={String(terrains.length)} />
            <StatCard
              icon={<Calendar size={22} />}
              label="Réservations (jour)"
              value="5"
              iconBg="bg-amber-100 text-warning"
            />
            <StatCard
              icon={<FileText size={22} />}
              label="Disponibles"
              value={String(terrains.filter((t) => t.available).length)}
            />
          </div>
          <Card>
            <h3 className="font-bold mb-3">Réservations du jour</h3>
            <ul className="text-sm space-y-2 text-neutral-600">
              <li>08:00 — Terrain Football — Groupe Digital 1</li>
              <li>14:00 — Terrain Basket — Groupe Gestion 2</li>
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
