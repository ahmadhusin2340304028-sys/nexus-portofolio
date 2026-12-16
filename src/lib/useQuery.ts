import { useEffect, useState } from 'react';

type Result<T> = PromiseLike<{ data: T | null; error: { message: string } | null }>;

export function useQuery<T>(fn: () => Result<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    fn().then((r) => {
      if (!alive) return;
      setData(r.data);
      setError(r.error?.message ?? null);
      setLoading(false);
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, error, loading };
}
