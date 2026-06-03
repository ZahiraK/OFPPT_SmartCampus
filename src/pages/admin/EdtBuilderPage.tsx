import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';
import { PageBackButton } from '@/components/shared/PageBackButton';

const schema = z.object({
  formateur: z.string().min(1),
  salle: z.string().min(1),
  groupe: z.string().min(1),
  pole: z.string().min(1),
  date: z.string().min(1),
  time: z.string().min(1),
  duration: z.number().min(1),
});

type FormData = z.infer<typeof schema>;

export function EdtBuilderPage() {
  const [conflict, setConflict] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setConflict(null);
    setSaved(false);
    // Mock 3 parallel conflict checks
    const checks = await Promise.all([
      Promise.resolve(data.formateur === 'Karim Bennani' && data.time === '09:00'),
      Promise.resolve(data.salle === 'Salle A12' && data.time === '09:00'),
      Promise.resolve(data.groupe === 'Digital 1' && data.time === '09:00'),
    ]);
    if (checks.some(Boolean)) {
      setConflict('Conflit détecté : formateur, salle ou groupe déjà occupé à cette heure. Essayez Salle B03 ou 11:00.');
      return;
    }
    setSaved(true);
    toast.success('Séance enregistrée dans Firestore');
  };

  return (
    <div>
      <PageBackButton fallbackTo="/admin/dashboard" />
      <h1 className="text-xl font-bold text-neutral-800 mb-4">Constructeur EDT</h1>
      <Card className="max-w-2xl">
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium">Formateur</label>
            <select {...register('formateur')} className="w-full h-10 mt-1 border rounded-lg px-3 text-sm">
              <option value="">—</option>
              <option>Karim Bennani</option>
              <option>Fatima Zahra</option>
            </select>
          </div>
          <Input label="Salle" error={errors.salle?.message} {...register('salle')} />
          <div>
            <label className="text-sm font-medium">Groupe</label>
            <select {...register('groupe')} className="w-full h-10 mt-1 border rounded-lg px-3 text-sm">
              <option value="">—</option>
              <option>Digital 1</option>
              <option>Digital 2</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Pôle</label>
            <select {...register('pole')} className="w-full h-10 mt-1 border rounded-lg px-3 text-sm">
              <option value="">—</option>
              <option>Digital/AI</option>
              <option>Pêche</option>
              <option>Gestion</option>
            </select>
          </div>
          <Input label="Date" type="date" {...register('date')} />
          <Input label="Heure" type="time" {...register('time')} />
          <Input label="Durée (h)" type="number" {...register('duration', { valueAsNumber: true })} />
          <div className="sm:col-span-2">
            <Button type="submit" className="w-full">Vérifier & enregistrer</Button>
          </div>
        </form>
        {conflict && (
          <Card className={cn('mt-4 !bg-red-50 border-red-200 animate-shake')}>
            <p className="text-danger text-sm font-medium">{conflict}</p>
          </Card>
        )}
        {saved && (
          <div className="mt-4 flex gap-2">
            <Button onClick={() => toast.success('EDT publié — notification envoyée')}>Publier</Button>
          </div>
        )}
      </Card>
    </div>
  );
}
