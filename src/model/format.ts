/** Format inches to the nearest 1/8 as a shop fraction: 60.375 -> 60 3/8" */
export function fmtIn(v: number): string {
  const sign = v < 0 ? '-' : '';
  const eighths = Math.round(Math.abs(v) * 8);
  const whole = Math.floor(eighths / 8);
  let num = eighths % 8;
  let den = 8;
  while (num && num % 2 === 0) {
    num /= 2;
    den /= 2;
  }
  const frac = num ? `${num}/${den}` : '';
  const body = whole && frac ? `${whole} ${frac}` : frac || `${whole}`;
  return `${sign}${body}"`;
}

export const usd = (v: number) =>
  v.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

/** Short link text for a source URL: its hostname, or "source" if it isn't a parseable URL. */
export function refHost(ref: string): string {
  try {
    return new URL(ref).hostname.replace(/^www\./, '');
  } catch {
    return 'source';
  }
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** Small counts as words, for step text: 3 -> "three". `cap` starts a sentence with it. */
export const numWord = (n: number, cap = false): string => {
  const w = WORDS[n] ?? String(n);
  return cap ? w[0].toUpperCase() + w.slice(1) : w;
};

/** When something last changed, short: "just now", "5 min ago", "3 h ago", "yesterday", "Dec 1", "Dec 1, 2025". */
export function ago(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const min = Math.floor((now.getTime() - then.getTime()) / 60_000);
  if (!Number.isFinite(min)) return '';
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  if (min < 24 * 60) return `${Math.floor(min / 60)} h ago`;
  if (min < 48 * 60) return 'yesterday';
  const sameYear = then.getFullYear() === now.getFullYear();
  return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
}
