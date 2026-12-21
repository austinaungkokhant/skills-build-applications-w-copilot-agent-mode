import { useEffect, useState } from 'react';

type JsonLoader<T> = (path: string) => Promise<T>;

export function useApiResource<T>(path: string, load: JsonLoader<T>) {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    setData(undefined);
    setLoading(true);
    setError(undefined);

    void load(path)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Unexpected API error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [load, path]);

  return { data, loading, error };
}
