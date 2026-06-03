import { useMemo } from 'react';
import { PartyPopper } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { EvenementCard } from '@/components/stagiaire/evenements/EvenementCard';
import { useAuth } from '@/hooks/useAuth';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { filterUpcomingEvenements } from '@/lib/evenements';
import type { Evenement } from '@/types';

export function EvenementsPage() {
  const { user } = useAuth();
  const { data: allEvents, loading } = useCollection<Evenement>(COLLECTIONS.evenements);

  const upcoming = useMemo(
    () => filterUpcomingEvenements(allEvents, { poleId: user?.poleId }),
    [allEvents, user?.poleId]
  );

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-[50vh] w-full">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full -m-4 lg:-m-6 p-4 lg:p-6">
      <header className="shrink-0 mb-6">
        <h1 className="text-xl font-bold text-neutral-800 flex items-center gap-2">
          <PartyPopper size={22} className="text-primary-400" />
          Événements campus
        </h1>
        <p className="text-sm text-neutral-500 mt-1">
          Affiches et activités à venir — format poster comme sur le campus.
        </p>
        {upcoming.length > 0 && (
          <p className="text-xs text-neutral-400 mt-2">
            {upcoming.length} événement{upcoming.length > 1 ? 's' : ''} à venir
          </p>
        )}
      </header>

      {upcoming.length === 0 ? (
        <Card className="flex-1 flex flex-col items-center justify-center text-center py-16 min-h-[40vh]">
          <PartyPopper size={48} className="text-neutral-300 mb-4" />
          <p className="font-medium text-neutral-700 text-lg">Aucun événement à venir</p>
          <p className="text-sm text-neutral-500 mt-2 max-w-md">
            Revenez plus tard : de nouvelles activités seront publiées par le CMC.
          </p>
        </Card>
      ) : (
        <div className="flex-1 min-h-0 overflow-auto -mx-1 px-1 pb-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-6 auto-rows-fr max-w-6xl mx-auto">
            {upcoming.map((event) => (
              <EvenementCard key={event.id} event={event} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
