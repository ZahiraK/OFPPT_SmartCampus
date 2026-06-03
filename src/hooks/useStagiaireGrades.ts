import { useCallback, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useCollection, where } from '@/hooks/useFirestore';
import { COLLECTIONS } from '@/lib/constants';
import { isDemoMode } from '@/lib/firebase';
import type { ModuleGrade } from '@/types';

export function useStagiaireGrades(enabled = true) {
  const { user } = useAuth();

  const postFilter = useCallback(
    (g: ModuleGrade) => g.stagiaireId === user?.uid && g.published === true,
    [user?.uid]
  );

  const constraints = useMemo(() => {
    if (isDemoMode || !user?.uid) return [];
    return [where('stagiaireId', '==', user.uid), where('published', '==', true)];
  }, [user?.uid]);

  return useCollection<ModuleGrade>(
    COLLECTIONS.moduleGrades,
    constraints,
    enabled && !!user,
    { postFilter }
  );
}
