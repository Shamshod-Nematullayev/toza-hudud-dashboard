import { useCallback, useState } from 'react';

export function useBusyMap() {
  const [busy, setBusy] = useState<Record<string, boolean>>({});

  const isBusy = useCallback((key: string) => Boolean(busy[key]), [busy]);

  const setKeyBusy = useCallback((key: string, value: boolean) => {
    setBusy((prev) => {
      if (value) return { ...prev, [key]: true };
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const withBusy = useCallback(
    async <T,>(key: string, fn: () => Promise<T>): Promise<T | undefined> => {
      if (busy[key]) return undefined;
      setKeyBusy(key, true);
      try {
        return await fn();
      } finally {
        setKeyBusy(key, false);
      }
    },
    [busy, setKeyBusy]
  );

  return { busy, isBusy, setKeyBusy, withBusy };
}
