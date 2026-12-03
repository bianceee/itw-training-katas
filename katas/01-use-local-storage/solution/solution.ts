import { useEffect, useState } from 'react';

export type SetValue<T> = (next: T | ((prev: T) => T)) => void;

function read<T>(key: string, initialValue: T): T {
  const raw = window.localStorage.getItem(key);
  if (raw === null) return initialValue;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return initialValue;
  }
}

export function useLocalStorage<T>(key: string, initialValue: T, options: { sync?: boolean } = {}): [T, SetValue<T>] {
  const sync = options.sync ?? true;
  const [value, setValue] = useState(() => read(key, initialValue));

  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  useEffect(() => {
    if (!sync) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key) return;
      if (event.newValue === null) {
        // The key was removed in the other tab: back to the initial value.
        setValue(initialValue);
        return;
      }
      setValue(JSON.parse(event.newValue) as T);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
    // initialValue is often a new [] each render: leave it out on purpose (read at event time is fine)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, sync]);

  return [value, setValue];
}
