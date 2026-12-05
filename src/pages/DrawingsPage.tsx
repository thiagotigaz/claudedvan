import { useEffect, useMemo, useState } from 'react';
import type { Project } from '../engine/compose';
import { Sheet } from '../draw/Sheet';
import { HoverCtx } from '../draw/prims';
import { SideView, sideBounds, sideFocus, SIDE_MIN_TEXT } from '../views/SideView';
import { RearView, rearBounds, rearFocus, REAR_MIN_TEXT } from '../views/RearView';
import { PlanView, planBounds, planFocus, PLAN_MIN_TEXT } from '../views/PlanView';
import { CornerView, cornerBounds, cornerFocus, CORNER_MIN_TEXT } from '../views/CornerView';
import { FloorView, floorBounds, floorFocus, FLOOR_MIN_TEXT } from '../views/FloorView';
import { DEFAULT_LAYERS, type Layers } from '../views/types';

const VIEWS = {
  side: {
    label: 'Side',
    caption: 'Standing inside, facing the driver-side wall. Rear doors on the left, front of the van to the right.',
    View: SideView,
    bounds: sideBounds,
    minText: SIDE_MIN_TEXT,
    focus: sideFocus,
  },
  rear: {
    label: 'Rear',
    caption: 'Standing at the open rear doors, looking forward. Driver side on the left.',
    View: RearView,
    bounds: rearBounds,
    minText: REAR_MIN_TEXT,
    focus: rearFocus,
  },
  plan: {
    label: 'Top',
    caption: 'Looking straight down with the roof off. Rear doors at the bottom.',
    View: PlanView,
    bounds: planBounds,
    minText: PLAN_MIN_TEXT,
    focus: planFocus,
  },
  corner: {
    label: 'Corner detail',
    caption: 'Rear driver-side corner from above, cut at bunk height. How the post, angle and glide pad guide the bunk. The other three corners mirror it.',
    View: CornerView,
    bounds: cornerBounds,
    minText: CORNER_MIN_TEXT,
    focus: cornerFocus,
  },
  floor: {
    label: 'Floor',
    caption: 'Cut through the floor next to a wall, looking along the van. Every layer is glued to the next so nothing can rub. Orange dots are glue.',
    View: FloorView,
    bounds: floorBounds,
    minText: FLOOR_MIN_TEXT,
    focus: floorFocus,
  },
} as const;
type ViewId = keyof typeof VIEWS;

const viewFromHash = (): ViewId => {
  const id = window.location.hash.split('/')[1];
  return id && id in VIEWS ? (id as ViewId) : 'side';
};

const LAYER_LABELS: Record<keyof Layers, string> = {
  dims: 'Dimensions',
  labels: 'Labels',
  lift: 'Rope and pulleys',
  drawers: 'Under-bed storage',
  mattress: 'Mattresses',
  ghost: 'Other bunk position',
};

/** Drawings of the bed and what is under it. They exist for the lifting-bunk bed so far. */
export function DrawingsPage({ project }: { project: Project }) {
  const { g } = project;
  const bed = project.recipe.modules.bed === 'bunk-over-bed';
  const slab = project.recipe.modules.underbed === 'slab-drawers';
  const [viewId, setViewId] = useState<ViewId>(viewFromHash);
  const [t, setT] = useState(() => (window.location.hash.endsWith('/raised') ? 1 : 0));

  // Each view has its own link: #drawings/side, /rear, /plan, /corner, /floor
  useEffect(() => {
    const want = `#drawings/${viewId}`;
    if (!window.location.hash.startsWith(want)) window.history.replaceState(null, '', want);
  }, [viewId]);
  const [layers, setLayers] = useState<Layers>(DEFAULT_LAYERS);
  const shownLayers = slab ? layers : { ...layers, drawers: false };
  const [hot, setHot] = useState<string | null>(null);
  const hover = useMemo(() => ({ hot, setHot }), [hot]);

  const view = VIEWS[viewId];
  const bounds = view.bounds(g);
  const partGroups = useMemo(() => {
    const m = new Map<string, typeof g.parts>();
    for (const part of project.parts) m.set(part.group, [...(m.get(part.group) ?? []), part]);
    return [...m];
  }, [project]);

  if (!bed) {
    return (
      <main className="page">
        <h1>Drawings</h1>
        <p className="lede">Drawings exist for the lower bed with a lifting bunk so far. Pick it on the Setup page, or use the Build page to see this build in 3D.</p>
      </main>
    );
  }

  return (
    <HoverCtx.Provider value={hover}>
      <div className="drawings">
        <section className="stage">
          <div className="stagebar">
            <div className="tabs" role="tablist" aria-label="View">
              {(Object.keys(VIEWS) as ViewId[]).map((id) => (
                <button key={id} type="button" role="tab" aria-selected={viewId === id} className={viewId === id ? 'active' : ''} onClick={() => setViewId(id)}>
                  {VIEWS[id].label}
                </button>
              ))}
            </div>
            <p>{view.caption}{!slab && ' Under-bed storage is not drawn for this recipe.'}</p>
          </div>
          <Sheet key={viewId} bounds={bounds} minText={view.minText} focus={view.focus(g)}>
            <view.View g={g} t={t} layers={shownLayers} />
          </Sheet>
          <div className="legend">
            <span><i className="sw lumber" /> lumber</span>
            <span><i className="sw ply" /> plywood</span>
            <span><i className="sw metal" /> steel, aluminum</span>
            <span><i className="sw foam" /> foam</span>
            <span><i className="sw insul" /> flare into wall</span>
            <span><i className="sw move" /> moves with the bunk</span>
            <span><i className="sw alt" /> pulled-out position</span>
            <span><i className="sw hidden" /> hidden behind</span>
            <span className="hint">Scroll to zoom · drag to pan · double-click to fit</span>
          </div>
        </section>

        <aside className="panel">
          <section>
            <h2>Bunk position</h2>
            <div className="slider">
              <button type="button" className={t === 0 ? 'active' : ''} onClick={() => setT(0)}>Sleep</button>
              <input
                id="bunk-pos"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={t}
                onChange={(e) => setT(Number(e.target.value))}
                aria-label="Bunk position between sleep and raised"
              />
              <button type="button" className={t === 1 ? 'active' : ''} onClick={() => setT(1)}>Raised</button>
            </div>
          </section>

          <section>
            <h2>Checks</h2>
            <ul className="checks">
              {project.checks.map((c) => (
                <li key={c.id} className={c.status} title={c.detail}>
                  <span className="pip" aria-label={c.status} />
                  <span className="name">{c.label}</span>
                  <span className="val">{c.value}</span>
                  <span className="detail">{c.detail}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2>Show</h2>
            <div className="layers">
              {(Object.keys(layers) as (keyof Layers)[]).map((k) => (
                <label key={k}>
                  <input id={`layer-${k}`} type="checkbox" checked={layers[k]} onChange={(e) => setLayers({ ...layers, [k]: e.target.checked })} />
                  {LAYER_LABELS[k]}
                </label>
              ))}
            </div>
          </section>

          <section>
            <h2>Parts</h2>
            <p className="sub">Hover a row to find the part in the drawing.</p>
            {partGroups.map(([group, rows]) => (
              <div key={group} className="partgroup">
                <h3>{group}</h3>
                <ul className="parts">
                  {rows.map((part) => (
                    <li
                      key={part.name}
                      className={hot === part.id ? 'hot' : ''}
                      onPointerEnter={() => setHot(part.id)}
                      onPointerLeave={() => setHot(null)}
                    >
                      <span className="qty">{part.qty}×</span>
                      <span className="name">{part.name}</span>
                      <span className="size">{part.size}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          <section>
            <h2>Dimensions</h2>
            <p className="sub">
              Every number comes from the van and the modules picked on the <a href="#setup">Setup page</a>. Change them there.
            </p>
          </section>
        </aside>
      </div>
    </HoverCtx.Provider>
  );
}
