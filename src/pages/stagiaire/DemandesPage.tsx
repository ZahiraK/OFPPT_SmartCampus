import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { DataTable } from '@/components/shared/DataTable';
import { Spinner } from '@/components/ui/Spinner';
import { useCollection } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { PageBackButton } from '@/components/shared/PageBackButton';
import type { Demande } from '@/types';

const schema = z.object({
  type: z.string().min(1),
  message: z.string().min(10),
});

export function DemandesPage() {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<Demande | null>(null);
  const { data, loading } = useCollection<Demande>(COLLECTIONS.demandes);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  });

  const statusVariant = (s: Demande['status']) => {
    const map = { pending: 'warning', processing: 'info', closed: 'success', rejected: 'danger' } as const;
    return map[s];
  };

  const onSubmit = (_data: z.infer<typeof schema>) => {
    toast.success('Demande envoyée');
    reset();
    setOpen(false);
  };

  return (
    <div>
      <PageBackButton fallbackTo="/stagiaire/dashboard" />
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold text-neutral-800">Demandes</h1>
        <Button onClick={() => setOpen(true)} className="hidden sm:flex"><Plus size={16} className="mr-1" />Nouvelle demande</Button>
      </div>
      {loading ? <Spinner /> : (
        <DataTable
          columns={[
            { key: 'type', header: 'Catégorie' },
            { key: 'message', header: 'Message', render: (r) => r.message.slice(0, 40) + '...' },
            { key: 'status', header: 'Statut', render: (r) => <Badge variant={statusVariant(r.status)}>{r.status}</Badge> },
            { key: 'createdAt', header: 'Date', render: (r) => new Date(r.createdAt).toLocaleDateString('fr-FR') },
          ]}
          data={data}
          onRowClick={setDetail}
        />
      )}
      <Button onClick={() => setOpen(true)} className="fixed bottom-6 right-6 rounded-full w-14 h-14 !p-0 sm:hidden shadow-card-hover">
        <Plus size={24} />
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Nouvelle demande">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <select {...register('type')} className="w-full h-10 px-3 border rounded-lg">
            <option value="">Catégorie</option>
            <option value="Attestation">Attestation</option>
            <option value="Réclamation">Réclamation</option>
            <option value="Autre">Autre</option>
          </select>
          {errors.type && <p className="text-xs text-danger">{errors.type.message}</p>}
          <textarea {...register('message')} rows={4} className="w-full p-3 border rounded-lg text-sm" placeholder="Description..." />
          {errors.message && <p className="text-xs text-danger">{errors.message.message}</p>}
          <input type="file" className="text-sm" />
          <Button type="submit" className="w-full">Envoyer</Button>
        </form>
      </Modal>
      {detail && (
        <div className="fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-sidebar z-50 p-6 overflow-y-auto">
          <Button variant="ghost" onClick={() => setDetail(null)}>Fermer</Button>
          <h2 className="text-lg font-bold mt-4">{detail.type}</h2>
          <p className="text-sm text-neutral-600 mt-2">{detail.message}</p>
          <Badge variant={statusVariant(detail.status)} className="mt-4">{detail.status}</Badge>
        </div>
      )}
    </div>
  );
}
