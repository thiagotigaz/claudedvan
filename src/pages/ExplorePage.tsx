import { useState } from 'react';
import { track } from '../analytics';
import { Card, keyOf } from '../components/BuildCards';
import { ALL_VANS, exploreCards, type CardKind, type ExploreCard } from '../gallery/explore';
import { VANS, vanGroups } from '../vans';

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
    // the hash names the page only, never the build
    if (window.location.hash !== '#explore') window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#explore`);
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
