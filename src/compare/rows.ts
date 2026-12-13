/** The shapes a build comparison is made of: sections of rows, one cell per build (compare-builds spec §6). */
import type { Status } from '../engine/types';

export interface Cell {
  /** what the view prints for this build */
  text: string;
  /** colours the cell when it comes from a check */
  status?: Status;
  /** dollars, when the cell is a price (the view can show a difference against the first build) */
  money?: number;
  /** the text is itself a formatted amount, so the view sets it in the mono font */
  mono?: boolean;
  /** the build has nothing here (an empty slot) */
  none?: boolean;
  /** lines folded under the cell: the names only in this build, the shopping lines not in every build */
  list?: string[];
  /** a colour (`#rrggbb`) the view draws as a swatch before the text */
  swatch?: string;
  /** the colour is our estimate, not a published swatch */
  approx?: boolean;
}

export interface Row {
  id: string;
  label: string;
  /** one per build, in the order the builds were given */
  cells: Cell[];
  /** every build reads the same here */
  same: boolean;
  /** money difference from the first build, per column (undefined for the first, or where no price applies) */
  delta?: (number | undefined)[];
}

export type SectionId = 'glance' | 'phase' | 'only' | 'parts' | 'options' | 'store' | 'lines' | 'checks' | 'finishes';

export interface Section {
  id: SectionId;
  name: string;
  rows: Row[];
}

const cents = (x: number | undefined) => Math.round((x ?? 0) * 100) / 100;

/** A row; `same` when every cell has the first cell's text, price and status. */
export function row(id: string, label: string, cells: Cell[], delta?: (number | undefined)[]): Row {
  const same = cells.every((c) => c.text === cells[0].text && c.status === cells[0].status && cents(c.money) === cents(cells[0].money));
  return { id, label, cells, same, ...(delta ? { delta } : {}) };
}

/** Each column's price less the first column's; the first has no difference. */
export function moneyDelta(cells: Cell[]): (number | undefined)[] {
  return cells.map((c, i) => (i === 0 ? undefined : cents(cents(c.money) - cents(cells[0].money))));
}
