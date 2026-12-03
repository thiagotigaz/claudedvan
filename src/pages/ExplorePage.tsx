import { useEffect, useRef, useState } from 'react';
import { track } from '../analytics';
import { compose } from '../engine/compose';
import { ALL_VANS, cardFacts, exploreCards, type CardFacts, type CardKind, type ExploreCard } from '../gallery/explore';
import { usd } from '../model/format';
import { VANS, vanById, vanGroups } from '../vans';

/** Card numbers already worked out this visit, so filtering back and forth doesn't compose again. */
const FACTS = new Map<string, CardFacts>();
const keyOf = (c: Pick<ExploreCard, 'kind' | 'id'>) => `${c.kind}:${c.id}`;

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

function Card({ card, open, onOpen }: { card: ExploreCard; open: boolean; onOpen: (card: ExploreCard) => void }) {
  const { ref, facts } = useFacts(card);
  const r = card.recipe;
  return (
    <div ref={ref} className={`card xcard${open ? ' on' : ''}`}>
      <button type="button" className="xopen" onClick={() => onOpen(card)} aria-pressed={open} title={`Look at ${r.name}, read-only`}>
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
      </button>
      {open && (
        <p className="xnow small">
          Showing now, read-only. See it on <a href="#build">Build</a>, <a href="#setup">Setup</a> or <a href="#budget">Budget</a>.
        </p>
      )}
    </div>
  );
}

/**
 * Explore: the gallery the owner picked and the samples, by van. A card opens the build read-only,
 * the way a share link does; the banner then offers "Start from this build".
 */
export function ExplorePage({ onOpen, viewing }: { onOpen: (card: ExploreCard) => void; viewing: { kind: CardKind; id: string } | null }) {
  const [van, setVan] = useState(ALL_VANS);
  const cards = exploreCards(van);
  const pick = (id: string) => {
    setVan(id);
    track('explore_filtered', { van_id: id });
  };
  const open = (card: ExploreCard) => {
    onOpen(card);
    track('gallery_build_opened', { build_id: card.id, kind: card.kind });
  };
  return (
    <main className="page explore">
      <h1>Explore</h1>
      <p className="lede">
        Builds to start from: the gallery first, then the samples. Open one to look around it on every page without changing yours, then
        start your own build from it.
      </p>
      <label className="xfilter">
        <span>Van</span>
        <select value={van} onChange={(e) => pick(e.target.value)}>
          <option value={ALL_VANS}>All vans</option>
          {vanGroups(VANS).map((m) => (
            <optgroup key={m.make} label={m.make}>
              {m.wheelbases.flatMap((w) => w.vans).map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      {cards.length === 0 ? (
        <p className="xempty muted">No builds for this van yet. Submit yours from Setup.</p>
      ) : (
        <div className="xcards">
          {cards.map((c) => (
            <Card key={keyOf(c)} card={c} open={viewing?.kind === c.kind && viewing.id === c.id} onOpen={open} />
          ))}
        </div>
      )}
    </main>
  );
}
