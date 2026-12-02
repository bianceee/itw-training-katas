// Kata 01 · useLocalStorage done right
// Run: npm run kata 01   ·   Check: npm run check 01   ·   Stuck: npm run hint 01
// This is the hook you wrote at Ecair. Fix it.

import { useCallback, useEffect, useState } from "react";

export type SetValue<T> = (next: T | ((prev: T) => T)) => void;

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  options: { sync?: boolean } = {},
): [T, SetValue<T>] {
  const sync = options.sync ?? true;

  console.log(initialValue);

  const [value, setValue] = useState(() => {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return initialValue;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return initialValue;
    }
  });

  // Spec: README → What to build
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  // Spec: README → What to build
  const handleStorage = (e: StorageEvent) => {
    console.log(e.newValue);
    console.log(e.key);
    if (!sync) return;

    if (e.key === key) setValue(e.newValue as T);
  };
  useEffect(() => {
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [key, value]);

  return [value, setValue];
}
