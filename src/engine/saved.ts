/**
 * Whether this browser already holds a saved build under `key`.
 * - `false`: nothing saved, so this is a first visit.
 * - `true`: something is saved (even if it is corrupt: the loader falls back to the sample, so this is a returning visitor).
 * - `'unknown'`: storage threw, so we cannot tell. Callers should not treat that as a first visit,
 *   or the intro would show again on every load.
 */
export function hasSavedBuild(storage: Pick<Storage, 'getItem'>, key: string): boolean | 'unknown' {
  try {
    return storage.getItem(key) !== null;
  } catch {
    return 'unknown';
  }
}
