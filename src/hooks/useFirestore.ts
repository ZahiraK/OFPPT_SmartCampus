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
  return mapped as T;
}

export function useCollection<T>(
  collectionName: string,
  constraints: QueryConstraint[] = [],
  enabled = true
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;

    if (isDemoMode) {
      const demo = getDemoCollection<T>(collectionName);
      setData(demo);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(collection(db, collectionName), ...constraints);
    const unsub = onSnapshot(
      q,
      (snap) => {
        setData(snap.docs.map((d) => mapDoc<T>(d.data(), d.id)));
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [collectionName, enabled, JSON.stringify(constraints.map((c) => String(c)))]);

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
