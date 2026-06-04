import { useEffect, useState, useCallback } from 'react';
import {
  collection,
  query,
  where,
  onSnapshot,
  getDocs,
  type QueryConstraint,
  type DocumentData,
} from 'firebase/firestore';
import { db, isDemoMode } from '@/lib/firebase';
import { getDemoCollection } from '@/lib/demoData';

function toDate(val: unknown): Date {
  if (val instanceof Date) return val;
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate();
  }
  if (typeof val === 'string' || typeof val === 'number') return new Date(val);
  return new Date();
}

function mapDoc<T>(data: DocumentData, id: string): T {
  const mapped = { ...data, id } as Record<string, unknown>;
  if (mapped.dateTime) mapped.dateTime = toDate(mapped.dateTime);
  if (mapped.date) mapped.date = toDate(mapped.date);
  if (mapped.createdAt) mapped.createdAt = toDate(mapped.createdAt);
  if (mapped.timestamp) mapped.timestamp = toDate(mapped.timestamp);
  if (mapped.uploadDate) mapped.uploadDate = toDate(mapped.uploadDate);
  if (mapped.updatedAt) mapped.updatedAt = toDate(mapped.updatedAt);
  return mapped as T;
}

export type UseCollectionOptions<T> = {
  postFilter?: (item: T) => boolean;
};

export function useCollection<T>(
  collectionName: string,
  constraints: QueryConstraint[] = [],
  enabled = true,
  options?: UseCollectionOptions<T>
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [demoTick, setDemoTick] = useState(0);

  useEffect(() => {
    if (!isDemoMode) return;
    const onRefresh = () => setDemoTick((n) => n + 1);
    window.addEventListener('cmc-grades-updated', onRefresh);
    window.addEventListener('cmc-cours-updated', onRefresh);
    window.addEventListener('cmc-demandes-updated', onRefresh);
    window.addEventListener('cmc-evenements-updated', onRefresh);
    window.addEventListener('cmc-edt-updated', onRefresh);
    return () => {
      window.removeEventListener('cmc-grades-updated', onRefresh);
      window.removeEventListener('cmc-cours-updated', onRefresh);
      window.removeEventListener('cmc-demandes-updated', onRefresh);
      window.removeEventListener('cmc-evenements-updated', onRefresh);
      window.removeEventListener('cmc-edt-updated', onRefresh);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const applyFilter = (items: T[]) =>
      options?.postFilter ? items.filter(options.postFilter) : items;

    if (isDemoMode) {
      const demo = applyFilter(getDemoCollection<T>(collectionName));
      setData(demo);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(collection(db, collectionName), ...constraints);
    const unsub = onSnapshot(
      q,
      (snap) => {
        setData(applyFilter(snap.docs.map((d) => mapDoc<T>(d.data(), d.id))));
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [
    collectionName,
    enabled,
    demoTick,
    JSON.stringify(constraints.map((c) => String(c))),
    options?.postFilter,
  ]);

  return { data, loading, error };
}

export function useFirestoreQuery<T>(
  collectionName: string,
  fetcher?: () => Promise<T[]>
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    try {
      if (isDemoMode) {
        setData(getDemoCollection<T>(collectionName));
      } else if (fetcher) {
        setData(await fetcher());
      } else {
        const snap = await getDocs(collection(db, collectionName));
        setData(snap.docs.map((d) => mapDoc<T>(d.data(), d.id)));
      }
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setLoading(false);
    }
  }, [collectionName, fetcher]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { data, loading, error, refetch };
}

export { where, collection };
