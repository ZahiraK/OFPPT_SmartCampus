import { useState } from 'react';
import { Database } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { seedDatabase } from '@/lib/seedData';

export function SeedButton() {
  const [loading, setLoading] = useState(false);

  if (!import.meta.env.DEV) return null;

  const handleSeed = async () => {
    if (localStorage.getItem('cmc-seeded')) {
      toast.info('Données déjà initialisées');
      return;
    }
    setLoading(true);
    try {
      const result = await seedDatabase();
      toast.success(result.message);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur seed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      size="sm"
      variant="secondary"
      onClick={handleSeed}
      disabled={loading}
      className="fixed bottom-4 left-4 z-50 shadow-card text-xs"
    >
      <Database size={14} className="mr-1" />
      {loading ? 'Seed...' : 'Seed DB'}
    </Button>
  );
}
