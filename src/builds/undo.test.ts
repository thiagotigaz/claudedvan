import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UNDO_MS, undoWindow } from './undo';

describe('the Undo after a delete', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends the delete only after the window closes', () => {
    const kept = vi.fn();
    const shown = vi.fn();
    const w = undoWindow<string>(kept, shown);
    w.start('a');
    expect(shown).toHaveBeenLastCalledWith('a');
    vi.advanceTimersByTime(UNDO_MS - 1);
    expect(kept).not.toHaveBeenCalled();
    expect(w.pending()).toBe('a');
    vi.advanceTimersByTime(1);
    expect(kept).toHaveBeenCalledTimes(1);
    expect(kept).toHaveBeenCalledWith('a');
    expect(shown).toHaveBeenLastCalledWith(null);
    expect(w.pending()).toBeNull();
    expect(w.undo()).toBeNull();
  });

  it('Undo gives the build back and the delete is never sent', () => {
    const kept = vi.fn();
    const w = undoWindow<string>(kept);
    w.start('a');
    vi.advanceTimersByTime(5_000);
    expect(w.undo()).toBe('a');
    vi.advanceTimersByTime(UNDO_MS * 2);
    expect(kept).not.toHaveBeenCalled();
  });

  it('a second delete keeps the first, and has its own 10 s', () => {
    const kept = vi.fn();
    const w = undoWindow<string>(kept);
    w.start('a');
    vi.advanceTimersByTime(4_000);
    w.start('b');
    expect(kept).toHaveBeenCalledWith('a');
    vi.advanceTimersByTime(UNDO_MS - 1);
    expect(kept).toHaveBeenCalledTimes(1);
    expect(w.undo()).toBe('b');
    vi.advanceTimersByTime(UNDO_MS);
    expect(kept).toHaveBeenCalledTimes(1);
  });

  it('leaving the page keeps the delete at once, and only once', () => {
    const kept = vi.fn();
    const w = undoWindow<string>(kept);
    w.start('a');
    w.flush();
    w.flush();
    vi.advanceTimersByTime(UNDO_MS);
    expect(kept).toHaveBeenCalledTimes(1);
  });
});
