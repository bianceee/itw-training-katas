import { useEffect, useRef, useState } from 'react';

export type SaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

export function useAutosave<T>(value: T, save: (value: T) => Promise<void>, delay = 800): SaveStatus {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const lastSaved = useRef(value);
  const unsaved = useRef<{ value: T } | null>(null);
  const saveCount = useRef(0);
  const saveRef = useRef(save);

  useEffect(() => {
    saveRef.current = save;
  });

  useEffect(() => {
    if (Object.is(value, lastSaved.current)) return;
    unsaved.current = { value };
    setStatus('pending');

    const timer = setTimeout(() => {
      unsaved.current = null;
      lastSaved.current = value;
      saveCount.current += 1;
      const id = saveCount.current;
      // Only the latest save may change the status: an older, slower one must not.
      const isLatestSave = () => id === saveCount.current;
      setStatus('saving');
      saveRef.current(value).then(
        () => {
          if (isLatestSave()) setStatus('saved');
        },
        () => {
          if (isLatestSave()) setStatus('error');
        },
      );
    }, delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  useEffect(() => {
    return () => {
      if (unsaved.current) saveRef.current(unsaved.current.value);
    };
  }, []);

  return status;
}
