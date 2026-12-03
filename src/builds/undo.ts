/**
 * The 10 s Undo after a build is deleted (story B5). The build leaves the list at once; the delete
 * only counts (`onKept`, which sends `build_deleted`) once the window closes without an Undo, or
 * when another delete, or leaving the page, ends it early. No React, no DOM: timers are injectable.
 */
export const UNDO_MS = 10_000;

export interface UndoTimers {
  set: (fn: () => void, ms: number) => unknown;
  clear: (handle: unknown) => void;
}

const realTimers: UndoTimers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

export interface UndoWindow<T> {
  /** Open the window for `item`. One already open is kept (closed) first. */
  start(item: T): void;
  /** Take the item back: the delete is undone and `onKept` is never called for it. Null when the window has closed. */
  undo(): T | null;
  /** Close the window now, keeping the delete. */
  flush(): void;
  /** The item whose delete can still be undone. */
  pending(): T | null;
}

/** `onChange` is told whenever the item that can be undone changes, so the page can show or hide Undo. */
export function undoWindow<T>(onKept: (item: T) => void, onChange: (item: T | null) => void = () => {}, ms = UNDO_MS, timers: UndoTimers = realTimers): UndoWindow<T> {
  let item: T | null = null;
  let handle: unknown = null;
  const close = (): T | null => {
    const was = item;
    if (handle !== null) timers.clear(handle);
    item = null;
    handle = null;
    return was;
  };
  const flush = () => {
    const was = close();
    if (was !== null) {
      onKept(was);
      onChange(null);
    }
  };
  return {
    start(next) {
      flush();
      item = next;
      handle = timers.set(flush, ms);
      onChange(next);
    },
    undo() {
      const was = close();
      if (was !== null) onChange(null);
      return was;
    },
    flush,
    pending: () => item,
  };
}
