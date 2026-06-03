import { Spinner } from '@/components/ui/Spinner';

export function NotesLoading() {
  return (
    <div className="flex justify-center py-16">
      <Spinner />
    </div>
  );
}

export function NotesSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-28 rounded-xl bg-white shadow-card" />
      <div className="h-10 rounded-lg bg-neutral-100" />
      <div className="h-20 rounded-xl bg-white shadow-card" />
      <div className="h-20 rounded-xl bg-white shadow-card" />
    </div>
  );
}
