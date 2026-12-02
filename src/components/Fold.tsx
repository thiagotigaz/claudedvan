import type { ReactNode } from 'react';

export interface FoldDef {
  id: string;
  title: string;
  /** one line shown on the folded header: what is picked, or what needs attention */
  summary: string;
  tone?: 'ok' | 'warn' | 'fail';
  /** what to do in this section, shown when it opens */
  guide: string;
  body: ReactNode;
}

/** One numbered section of the page. Only one is open at a time; Next opens the one below. */
export function Fold({ n, f, open, onToggle, next }: { n: number; f: FoldDef; open: boolean; onToggle: (id: string) => void; next?: FoldDef }) {
  return (
    <section className={`fold${open ? ' open' : ''}`} id={`fold-${f.id}`}>
      <h2 className="fold-head">
        <button type="button" aria-expanded={open} aria-controls={`foldbody-${f.id}`} onClick={() => onToggle(f.id)}>
          <span className="fold-n">{n}</span>
          <span className="fold-title">{f.title}</span>
          <span className={`fold-sum${f.tone ? ` ${f.tone}` : ''}`}>{f.summary}</span>
          <span className="chev" aria-hidden="true" />
        </button>
      </h2>
      {open && (
        <div className="fold-body" id={`foldbody-${f.id}`}>
          {f.guide && <p className="fold-guide">{f.guide}</p>}
          {f.body}
          {next && (
            <div className="fold-next">
              <button type="button" className="play" onClick={() => onToggle(next.id)}>Next: {next.title} →</button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
