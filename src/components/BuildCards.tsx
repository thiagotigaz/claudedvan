import { useEffect, useRef, useState } from 'react';
import { compose } from '../engine/compose';
import { cardFacts, type CardFacts, type ExploreCard } from '../gallery/explore';
import { usd } from '../model/format';
import { vanById } from '../vans';

/** Card numbers already worked out this visit, so filtering back and forth doesn't compose again. */
const FACTS = new Map<string, CardFacts>();
export const keyOf = (c: Pick<ExploreCard, 'kind' | 'id'>) => `${c.kind}:${c.id}`;

/**
 * The card's numbers, composed only once the card scrolls near the screen, and one card per task,
 * so a long gallery never holds up the page.
 */
function useFacts(card: ExploreCard) {
  const ref = useRef<HTMLDivElement>(null);
  const key = keyOf(card);
  const [facts, setFacts] = useState<CardFacts | undefined>(() => FACTS.get(key));
  useEffect(() => {
    if (facts) return;
    const el = ref.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = () => {
      timer = setTimeout(() => {
        const f = cardFacts(compose(card.recipe));
        FACTS.set(key, f);
        setFacts(f);
      }, 0);
    };
    // without IntersectionObserver (old browsers, headless tools) every card composes, one by one
    if (typeof IntersectionObserver === 'undefined') {
      run();
      return () => clearTimeout(timer);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        run();
      },
      { rootMargin: '300px' },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, [facts, key, card.recipe]);
  return { ref, facts };
}

export interface CardProps {
  card: ExploreCard;
  /** the card being looked at */
  open: boolean;
  /** the page the card is on: Setup is not linked from its own "Showing now" line */
  page?: 'explore' | 'setup';
  onOpen: (card: ExploreCard) => void;
  /** "Start from this" shows only when this is given */
  onStart?: (card: ExploreCard) => void;
  startDisabled?: boolean;
  startTitle?: string;
  /** marks the card as the one the open build came from, without looking at it */
  current?: boolean;
}

/** A build card: what the build is and costs, then "Look around" and, where offered, "Start from this". */
export function Card({ card, open, page = 'explore', onOpen, onStart, startDisabled = false, startTitle, current = false }: CardProps) {
  const { ref, facts } = useFacts(card);
  const r = card.recipe;
  return (
    <div ref={ref} className={`card xcard${open || current ? ' on' : ''}`}>
      <div className="xbody">
        <span className="xkind">{card.label ?? (card.kind === 'gallery' ? 'From the gallery' : 'Sample')}</span>
        <strong className="xname">{r.name}</strong>
        <span className="xvan">{vanById(r.van).name}</span>
        {r.blurb && <span className="xblurb">{r.blurb}</span>}
        {card.note && <span className="xblurb">{card.note}</span>}
        <span className="xfacts">
          {facts ? (
            <>
              <span className="mono">{usd(facts.price)}</span>
              <span>{facts.seats === undefined ? 'Factory seats' : `${facts.seats} seats`}</span>
              <span>{facts.sleeps ? `Sleeps ${facts.sleeps}` : 'No bed'}</span>
            </>
          ) : (
            <span className="muted">Working out the price…</span>
          )}
        </span>
        {card.credit && <span className="xcredit">Shared by {card.credit}</span>}
      </div>
      <div className="xactions">
        <button type="button" onClick={() => onOpen(card)} aria-pressed={open} title={`Look at ${r.name}, read-only`}>
          Look around
        </button>
        {onStart && (
          <button type="button" onClick={() => onStart(card)} disabled={startDisabled} title={startTitle ?? `Start a new build from ${r.name}`}>
            Start from this
          </button>
        )}
      </div>
      {open && (
        <p className="xnow small">
          {page === 'setup' ? (
            <>
              Showing now, read-only. See it on <a href="#build">Build</a> or <a href="#budget">Budget</a>, or start from it.
            </>
          ) : (
            <>
              Showing now, read-only. See it on <a href="#build">Build</a>, <a href="#setup">Setup</a> or <a href="#budget">Budget</a>.
            </>
          )}
        </p>
      )}
    </div>
  );
}
