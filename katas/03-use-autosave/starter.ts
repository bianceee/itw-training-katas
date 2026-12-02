// Kata 03 · useAutosave for a document editor
// Run: npm run kata 03   ·   Check: npm run check 03   ·   Stuck: npm run hint 03

import { useEffect, useRef, useState } from "react";

export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

/** Saves `value` once it stops changing for `delay` ms. Returns the save status. */
export function useAutosave<T>(
  value: T,
  save: (value: T) => Promise<void>,
  delay = 800,
): SaveStatus {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const lastSaved = useRef(value);
  const saveId = useRef(0);
  const pending = useRef<T | null>(null);

  useEffect(() => {
    // Spec: README → What to build
    if (Object.is(value, lastSaved.current)) return;
    pending.current = value;
    setStatus("pending");

    let timerId = setTimeout(() => {
      setStatus("saving");
      const id = ++saveId.current;
      save(value)
        .then(() => {
          if (id === saveId.current) setStatus("saved");
        })
        .catch(() => {
          if (id === saveId.current) setStatus("error");
        });
    }, delay);
    return () => clearTimeout(timerId);
  }, [value, delay]);

  // Spec: README → What to build
  useEffect(() => {}, []);

  return status;
}
