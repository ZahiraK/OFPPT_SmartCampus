import { useCallback, useEffect, useState } from 'react';
import {
  addClassResource,
  getAllClassResources,
  getResourcesForClass,
} from '@/lib/classResources';
import type { CoursFile } from '@/types';

export function useClassResources(classId?: string) {
  const [items, setItems] = useState<CoursFile[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setItems(classId ? getResourcesForClass(classId) : getAllClassResources());
    setLoading(false);
  }, [classId]);

  useEffect(() => {
    refresh();
    const onChange = () => refresh();
    window.addEventListener('cmc-resources-changed', onChange);
    return () => window.removeEventListener('cmc-resources-changed', onChange);
  }, [refresh]);

  const publish = useCallback(
    (resource: Omit<CoursFile, 'id' | 'uploadDate'>) => {
      const created = addClassResource(resource);
      refresh();
      return created;
    },
    [refresh]
  );

  return { items, loading, publish, refresh };
}
