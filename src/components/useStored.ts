import { type Dispatch, type SetStateAction, useEffect, useState } from 'react';

/** A small piece of page state kept in this browser. Storage can be missing; the page works without it. */
export function useStored<T>(key: string, init: T): [T, Dispatch<SetStateAction<T>>] {
  const [v, setV] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? init : (JSON.parse(raw) as T);
    } catch {
      return init;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      // private window or storage full: keep it for this visit only
    }
  }, [key, v]);
  return [v, setV];
}
