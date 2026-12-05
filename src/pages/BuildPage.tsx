import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { compose } from '../engine/compose';
import { describe } from '../engine/describe';
import { howOf, PHASES, swapItem, type Recipe, type RunSystem, type ViewKey } from '../engine/types';
import * as THREE from 'three';
import { fmtIn, usd } from '../model/format';
import { LayoutTable } from './LayoutTable';
import { LineRow } from '../components/Buy';
import { say, stopSpeaking } from '../components/speak';
import { track, trackOnce } from '../analytics';
import { toolById } from '../tools';
import { Box, CameraWatch, FirstFrame, FixtureMesh, KIND_TOKEN, LabelProjector, RunMesh, ShellLines, StillEdges, SurfaceMesh, SYSTEM_LABEL, SYSTEM_TOKEN, useTokens, V, type Handlers } from '../scene/Scene';
import type { StillItem } from '../scene/stillEdges';

const VIEWS: Record<ViewKey, { label: string; pos: (L: number) => [number, number, number] }> = {
  aisle: { label: 'Aisle', pos: (L) => [125, 105, -(L / 2 + 165)] },
  rear: { label: 'Rear doors', pos: () => [-75, 90, 150] },
  side: { label: 'Side', pos: (L) => [255, 55, -L / 2] },
  top: { label: 'Above', pos: (L) => [0, 290, -L / 2 + 1] },
  under: { label: 'Under the van', pos: (L) => [120, -175, -L / 2 + 70] },
};

/** #build/<step>/<view>/<selected>/<instruction>, so any moment can be linked and screenshotted. */
const fromHash = () => {
  const [, step, view, sel, sub] = window.location.hash.replace('#', '').split('/');
  const n = Number(sub);
  return { step, view: view && view in VIEWS ? (view as ViewKey) : undefined, sel: sel ? decodeURIComponent(sel) : null, sub: sub && n >= 1 ? n - 1 : null };
};

/** How you got to a step, for analytics. */
type StepVia = 'arrow' | 'key' | 'picker' | 'link' | 'play';

const SURFACE_OPACITY = { steel: 0.07, pillar: 0.55, insul: 0.4, panel: 0.9 } as const;

const READ_KEY = 'camper-workbench.readAloud';
const readAloudSaved = () => {
  try {
    return localStorage.getItem(READ_KEY) === '1';
  } catch {
    return false;
  }
};

/** A touch screen at phone width: one finger scrolls the page, two fingers turn the 3D (spec 3.2).
 *  Wider than this the 3D sits in a grid with its own scrolling panels, so one finger can turn it. */
const TOUCH_PHONE = '(pointer: coarse) and (max-width: 900px)';

// OrbitControls reads these on every touch. The first is its own default; the second leaves one finger
// to the page (no action) and lets two fingers turn and zoom. Both are always passed, so a switch back
// to the default can't be missed.
const TOUCH_DEFAULT = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
const TOUCH_TWO_FINGERS = { ONE: null as unknown as THREE.TOUCH, TWO: THREE.TOUCH.DOLLY_ROTATE };

const HINT_KEY = 'camper-workbench.turnHintSeen';
const hintSaved = () => {
  try {
    return localStorage.getItem(HINT_KEY) === '1';
  } catch {
    return false;
  }
};

/** True while the media query matches. */
function useMedia(query: string) {
  const [on, setOn] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia(query);
    const update = () => setOn(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);
  return on;
}

/** OrbitControls sets touch-action to none on what it attaches to, every time it attaches. This runs
 *  after that (it waits for the controls to be the default) and sets what the page wants. */
function CanvasTouchAction({ value }: { value: 'pan-y' | 'none' }) {
  const controls = useThree((s) => s.controls) as unknown as { domElement?: HTMLElement | null } | null;
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    for (const el of new Set([controls?.domElement, canvas])) if (el instanceof HTMLElement) el.style.touchAction = value;
  }, [controls, canvas, value]);
  return null;
}

export function BuildPage({ recipe, setRecipe, onHash, readOnly = false }: { recipe: Recipe; setRecipe: (r: Recipe) => void; onHash: (h: string) => void; readOnly?: boolean }) {
  const swap = (asked: string, to: string) => setRecipe(swapItem(recipe, asked, to));
  // a shared build is only shown: no part swaps
  const onSwap = readOnly ? undefined : swap;
  const get = useTokens();
  const initial = useMemo(fromHash, []);
  const [t, setT] = useState(0);
  const [open, setOpen] = useState(false);
  const project = useMemo(() => compose(recipe, { t, open }), [recipe, t, open]);
  const { steps, stepIndex, g, p } = project;
  const [stepId, setStepId] = useState(() => (initial.step && stepIndex.has(initial.step) ? initial.step : steps[0].id));
  const cur = stepIndex.get(stepId) ?? 0;
  const step = steps[cur];
  const [view, setView] = useState<ViewKey>(initial.view ?? step.view ?? 'aisle');
  const [only, setOnly] = useState(false);
  const [seeThrough, setSeeThrough] = useState(false);
  const [showAnchors, setShowAnchors] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(initial.sel);
  const [cam, setCam] = useState<{ side: -1 | 0 | 1; above: boolean }>({ side: 0, above: false });
  // the instruction you are on inside the step, and the play-through
  const [sub, setSub] = useState<number | null>(initial.sub);
  const [playing, setPlaying] = useState(false);
  const [playAll, setPlayAll] = useState(false);
  // read from the play clock, so ticking it does not restart the instruction being read
  const keepGoing = useRef(playAll);
  useEffect(() => {
    keepGoing.current = playAll;
  }, [playAll]);
  const [readAloud, setReadAloud] = useState(readAloudSaved);
  const [appear, setAppear] = useState<{ t0: number; sub: number | null }>({ t0: 0, sub: null });
  const subs = step.how.map(howOf);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  // phone: the 3D can open full screen; inline, two fingers turn it
  const touch = useMedia(TOUCH_PHONE);
  const [full, setFull] = useState(false);
  // phone: the legend folds to one line
  const [legendOpen, setLegendOpen] = useState(false);
  const inline = touch && !full;
  const stageEl = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState(false);
  const hintDone = useRef<boolean | null>(null);
  if (hintDone.current === null) hintDone.current = hintSaved();
  const labelEls = useRef(new Map<string, HTMLElement>());
  const leaderEl = useRef<SVGPathElement>(null);
  const L = g.shell.length;
  const H = p.interiorHeight;
  const target = useMemo(() => V(0, 30, L / 2), [L]);

  // the full-screen 3D is a phone thing: widen the window and it closes
  useEffect(() => {
    if (!touch) setFull(false);
  }, [touch]);
  // full screen: the page behind doesn't scroll
  useEffect(() => {
    if (!full) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = before;
    };
  }, [full]);
  // inline on a phone, one finger scrolls the page, and a second finger must not (browsers scroll
  // with two fingers too, which would cancel the turn). Needs a listener that may call preventDefault.
  useEffect(() => {
    const el = stageEl.current;
    if (!el || !inline) return;
    const twoFingers = (e: TouchEvent) => {
      if (e.touches.length > 1 && e.cancelable) e.preventDefault();
    };
    el.addEventListener('touchmove', twoFingers, { passive: false });
    return () => el.removeEventListener('touchmove', twoFingers);
  }, [inline]);
  // "Two fingers to turn": shown for 3 s on the first touch of the 3D, once per browser
  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(false), 3000);
    return () => clearTimeout(timer);
  }, [hint]);
  const firstTouch = (e: { target: EventTarget }) => {
    if (!inline || hintDone.current || (e.target instanceof Element && e.target.closest('button'))) return;
    hintDone.current = true;
    setHint(true);
    try {
      localStorage.setItem(HINT_KEY, '1');
    } catch {
      // storage can be unavailable; the ref keeps it to once for this visit
    }
  };
  const toggleFull = () => {
    setHint(false);
    setFull(!full);
  };

  // a recipe change can remove the current step
  useEffect(() => {
    if (!stepIndex.has(stepId)) setStepId(steps[0].id);
  }, [stepIndex, stepId, steps]);

  useEffect(() => {
    const h = `#build/${stepId}/${view}${sel || sub !== null ? `/${sel ? encodeURIComponent(sel) : ''}` : ''}${sub !== null ? `/${sub + 1}` : ''}`;
    if (window.location.hash !== h) window.history.replaceState(null, '', h);
    onHash(h);
  }, [stepId, view, sel, sub, onHash]);

  // a link pasted into this tab, or a step link from another page
  useEffect(() => {
    const on = () => {
      const h = fromHash();
      if (h.step && stepIndex.has(h.step) && h.step !== stepId) {
        via.current = 'link';
        setStepId(h.step);
      }
      if (h.view) goTo(h.view);
      setSel(h.sel);
      setSub(h.sub);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  });

  const goTo = (k: ViewKey) => {
    setView(k);
    const c = controls.current;
    if (!c) return;
    const [x, y, z] = VIEWS[k].pos(L);
    c.object.position.set(x, y, z);
    c.target.copy(target);
    c.update();
  };
  const goStep = (i: number, how: StepVia, keepPlaying = false) => {
    const s = steps[Math.max(0, Math.min(steps.length - 1, i))];
    if (s.id !== stepId) via.current = how;
    setStepId(s.id);
    setSub(keepPlaying ? 0 : null);
    if (!keepPlaying) {
      setPlaying(false);
      stopSpeaking();
    }
    setAppear({ t0: performance.now(), sub: null });
    const v = (keepPlaying ? howOf(s.how[0]).view : undefined) ?? s.view;
    if (v && v !== view) goTo(v);
  };
  const goSub = (i: number) => {
    setSub(i);
    setAppear({ t0: performance.now(), sub: i });
    // while playing, the play clock does the reading
    if (readAloud && !playing && subs[i]) say([subs[i].text]);
    const v = subs[i]?.view ?? step.view;
    if (v && v !== view) goTo(v);
  };
  // one event per step you stop on: holding an arrow key through ten steps sends the last one
  const via = useRef<StepVia | null>(null);
  useEffect(() => {
    const how = via.current;
    if (!how) return;
    const timer = setTimeout(() => {
      via.current = null;
      track('build_step_viewed', { step_index: cur + 1, step_id: stepId, phase: step.phase, method: how });
    }, 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepId]);
  const togglePlay = () => {
    if (readAloud) track(playing ? 'voice_paused' : 'voice_played', { step_id: stepId });
    setPlaying(!playing);
  };
  const moveBunk = (x: number) => {
    setT(x);
    trackOnce(`slider:${stepId}`, 'slider_used', { step_id: stepId });
  };
  const toggleReadAloud = (on: boolean) => {
    setReadAloud(on);
    if (!on) stopSpeaking();
    try {
      localStorage.setItem(READ_KEY, on ? '1' : '0');
    } catch {
      // storage can be unavailable; the choice still holds for this visit
    }
  };
  // play: each instruction in turn, then on to the next step if asked. Read aloud, the next one
  // starts when the voice finishes; otherwise on a timer that allows for the length of the text.
  useEffect(() => {
    if (!playing) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const next = () => {
      if (sub === null) goSub(0);
      else if (sub < subs.length - 1) goSub(sub + 1);
      else if (keepGoing.current && cur < steps.length - 1) goStep(cur + 1, 'play', true);
      else setPlaying(false);
    };
    const text = sub === null ? undefined : subs[sub]?.text;
    const onTimer = () => (timer = setTimeout(next, text === undefined ? 400 : Math.min(9000, 2500 + text.length * 28)));
    if (!readAloud || text === undefined) {
      onTimer();
      return () => clearTimeout(timer);
    }
    // the first instruction of a step comes after the step's title
    const stop = say(sub === 0 ? [step.title, text] : [text], (spoke) => (spoke ? (timer = setTimeout(next, 700)) : onTimer()));
    return () => {
      stop();
      clearTimeout(timer);
    };
    // only a new instruction, step, play state or voice setting restarts the clock
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, sub, stepId, readAloud]);
  // leaving the page stops the voice
  useEffect(() => stopSpeaking, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') goStep(cur + 1, 'key');
      if (e.key === 'ArrowLeft') goStep(cur - 1, 'key');
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        goSub(Math.min(subs.length - 1, (sub ?? -1) + 1));
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        goSub(Math.max(0, (sub ?? 1) - 1));
      }
      if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      }
      if (e.key === 'Escape') {
        setSel(null);
        setFull(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const idx = (s: string) => stepIndex.get(s) ?? Infinity;
  const visible = (s: string, until?: string) => (only ? idx(s) === cur : idx(s) <= cur && (!until || cur < idx(until)));
  const now = (s: string) => idx(s) === cur;

  const handlers: Handlers = {
    over: (id) => (e: ThreeEvent<PointerEvent | MouseEvent>) => {
      e.stopPropagation();
      setHover(id);
    },
    out: () => setHover(null),
    click: (id) => (e: ThreeEvent<PointerEvent | MouseEvent>) => {
      e.stopPropagation();
      setSel(id);
      track('part_clicked', { part_id: id, step_id: stepId });
    },
  };

  // what the current instruction points at
  const show = sub !== null ? subs[sub]?.show : undefined;
  const spot = (id: string, kind: 'part' | 'run' | 'fixture' | 'anchor', extra?: string) =>
    !!show?.some(
      (tok) =>
        tok === id ||
        (tok.endsWith('*') && id.startsWith(tok.slice(0, -1))) ||
        (tok === '@fixtures' && kind === 'fixture') ||
        (tok === '@runs' && kind === 'run') ||
        (tok.startsWith('@runs:') && kind === 'run' && extra === tok.slice(6)) ||
        (tok.startsWith('@anchors:') && kind === 'anchor' && extra === tok.slice(9)),
    );
  const hot = (id: string) => id === sel || id === hover;
  // wall layers on the camera's side, and the ceiling from above, step aside so you can see in
  const inTheWay = (s: (typeof project.solids)[number]) =>
    (s.layer === 'wall' && cam.side !== 0 && Math.sign(s.x0 + s.x1) === cam.side) || (s.layer === 'ceiling' && cam.above);
  // once the panels are on, what is inside the walls is hidden unless you ask to see it
  const panelsAt = Math.min(...project.surfaces.filter((s) => s.kind === 'panel').map((s) => idx(s.step)));
  const closed = cur >= panelsAt && !seeThrough && !only;
  const shown = project.solids.filter((s) => visible(s.step, s.until) && !inTheWay(s) && !(closed && s.layer));
  const surfaces = project.surfaces.filter((s) => visible(s.step) && !(closed && s.kind === 'insul'));
  const runs = closed ? [] : project.runs.filter((r) => visible(r.step));
  const fixtures = project.fixtures.filter((f) => visible(f.step) && !(closed && f.system !== 'dc' && f.system !== 'ac' && f.system !== 'spk'));
  // fastening points of this step always; earlier ones when asked
  const anchors = project.anchors.filter((a) => (showAnchors ? visible(a.step) : now(a.step) || (visible(a.step) && spot(a.type, 'anchor', a.type))));
  // things that drop in: everything new in this step, or what the current instruction points at
  const appearFor = (id: string, step: string, kind: 'part' | 'run' | 'fixture', extra?: string) =>
    appear.t0 && step === stepId && (appear.sub === null || spot(id, kind, extra)) ? appear.t0 : undefined;
  const stillItems: StillItem[] = [];
  const anchorColor = new Map(project.anchorTypes.map((a) => [a.type, a.color]));

  const selected = sel ? describe(project, sel) : null;
  const hovered = hover && hover !== sel ? describe(project, hover) : null;

  // what this step adds, for the chips in the panel
  const stepThings = useMemo(() => {
    const ids = new Set<string>();
    for (const s of project.solids) if (s.step === stepId) ids.add(s.part);
    for (const r of project.runs) if (r.step === stepId) ids.add(r.id);
    return [...ids].map((id) => ({ id, d: describe(project, id) })).filter((x) => x.d);
  }, [project, stepId]);
  const stepLines = project.bom.filter((l) => l.step === stepId);
  const spentThrough = steps.slice(0, cur + 1).reduce((s, x) => s + (project.totals.byStep.get(x.id) ?? 0), 0);
  const phase = PHASES.find((ph) => ph.id === step.phase)!;
  const needs = (step.needs ?? []).filter((n) => stepIndex.has(n));
  const done = new Set(recipe.done ?? []);
  const isDone = done.has(stepId);
  const toggleDone = () => !readOnly && setRecipe({ ...recipe, done: isDone ? [...done].filter((x) => x !== stepId) : [...done, stepId] });
  const notReady = needs.filter((n) => !done.has(n));
  const finished = steps.filter((s) => done.has(s.id)).length;
  const unlocks = steps.filter((s) => s.needs?.includes(stepId));
  const systems = [...new Set(runs.map((r) => r.system))];

  // ---- name tags in 3D: what the current instruction points at, or what this step adds ----
  const stepIds = new Set(stepThings.map((x) => x.id));
  const tagAll = sub === null && stepIds.size <= 12;
  const want = (id: string, kind: 'part' | 'run' | 'fixture' | 'anchor', extra?: string) => (show ? spot(id, kind, extra) : tagAll && stepIds.has(id));
  const labels: { key: string; at: THREE.Vector3; text: string; sub?: string }[] = [];
  const nameOf = (id: string) => describe(project, id)?.title ?? id;
  const clusters = new Map<string, { x0: number; x1: number; top: number; d0: number; d1: number; part: string }>();
  for (const s of shown) {
    if (!want(s.part, 'part')) continue;
    const cx = (s.x0 + s.x1) / 2;
    const key = `${s.part}:${Math.abs(cx) > 6 ? Math.sign(cx) : 0}`;
    const c = clusters.get(key);
    if (c) Object.assign(c, { x0: Math.min(c.x0, s.x0), x1: Math.max(c.x1, s.x1), top: Math.max(c.top, s.h1), d0: Math.min(c.d0, s.d0), d1: Math.max(c.d1, s.d1) });
    else clusters.set(key, { x0: s.x0, x1: s.x1, top: s.h1, d0: s.d0, d1: s.d1, part: s.part });
  }
  for (const [key, c] of clusters) labels.push({ key, at: V((c.x0 + c.x1) / 2, c.top + 3, (c.d0 + c.d1) / 2), text: nameOf(c.part) });
  const seenSurf = new Set<string>();
  for (const s of surfaces) {
    const key = `${s.part}:${s.side}`;
    if (!want(s.part, 'part') || seenSurf.has(key)) continue;
    seenSurf.add(key);
    const h = s.side === 0 ? H + s.offset : (s.h0 + s.h1) / 2;
    labels.push({ key, at: V(s.side * (g.halfAt(Math.min(h, H)) + s.offset), h, (s.d0 + s.d1) / 2), text: nameOf(s.part) });
  }
  const litRuns = runs.filter((r) => want(r.id, 'run', r.system));
  if (litRuns.length <= 8) for (const r of litRuns) labels.push({ key: r.id, at: V(...r.pts[Math.floor(r.pts.length / 2)]), text: r.label, sub: r.ft ? `${r.ft} ft` : undefined });
  else
    for (const sys of new Set(litRuns.map((r) => r.system))) {
      const list = litRuns.filter((r) => r.system === sys);
      labels.push({ key: `sys:${sys}`, at: V(...list[0].pts[Math.floor(list[0].pts.length / 2)]), text: `${SYSTEM_LABEL[sys as RunSystem]} runs`, sub: `${list.length} of them` });
    }
  if (show) {
    for (const f of fixtures.filter((x) => spot(x.id, 'fixture'))) labels.push({ key: f.id, at: V(f.x, f.h + 3, f.d), text: f.label, sub: stepId === 'layout' ? `${fmtIn(f.h + g.floor.top)} up` : undefined });
    for (const t of project.anchorTypes.filter((a) => spot(a.type, 'anchor', a.type))) {
      const list = anchors.filter((a) => a.type === t.type);
      if (list.length) labels.push({ key: `a:${t.type}`, at: V(list[0].x, list[0].h + 3, list[0].d), text: t.label, sub: `${list.length} of them` });
    }
  }

  return (
    <div className="build">
      <nav className="steprail" aria-label="Build steps">
        {PHASES.map((ph) => {
          const list = steps.filter((s) => s.phase === ph.id);
          if (!list.length) return null;
          return (
            <section key={ph.id}>
              <h2>{ph.name}</h2>
              <ol>
                {list.map((s) => {
                  const i = idx(s.id);
                  const cost = project.totals.byStep.get(s.id);
                  return (
                    <li key={s.id} className={`${i === cur ? 'on' : ''}${done.has(s.id) ? ' done' : ''}`}>
                      <button type="button" onClick={() => goStep(i, 'picker')} aria-current={i === cur ? 'step' : undefined}>
                        <span className="n">{done.has(s.id) ? '✓' : i + 1}</span>
                        <span className="tt">{s.title}</span>
                        {cost ? <span className="cost">{usd(cost)}</span> : null}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </nav>

      <section className="stage">
        <div className="stagebar stepbar">
          <button type="button" onClick={() => goStep(cur - 1, 'arrow')} disabled={cur === 0} aria-label="Previous step">‹</button>
          <div className="stepname">
            <span className="muted">Step {cur + 1} of {steps.length} · {phase.name}</span>
            <strong title={step.title}>{step.title}</strong>
          </div>
          <button type="button" onClick={() => goStep(cur + 1, 'arrow')} disabled={cur === steps.length - 1} aria-label="Next step">›</button>
          <select className="stepselect" value={stepId} onChange={(e) => goStep(idx(e.target.value), 'picker')} aria-label="Jump to step">
            {steps.map((s, i) => (
              <option key={s.id} value={s.id}>{i + 1}. {s.title}</option>
            ))}
          </select>
        </div>
        <div
          ref={stageEl}
          className={`sheet model3d${full ? ' full' : ''}`}
          onPointerDown={(e) => e.pointerType === 'touch' && firstTouch(e)}
          onTouchStart={(e) => e.touches.length > 1 && setHint(false)}
        >
          <Canvas frameloop="demand" camera={{ position: VIEWS[view].pos(L), fov: 40, near: 1, far: 3000 }} gl={{ antialias: true, preserveDrawingBuffer: true }} onPointerMissed={() => setSel(null)}>
            <color attach="background" args={[get('--surface')]} />
            <hemisphereLight args={['#ffffff', '#8a8378', 1.6]} />
            <directionalLight position={[60, 140, 80]} intensity={1.3} />
            <directionalLight position={[-80, 60, -120]} intensity={0.5} />
            <directionalLight position={[0, -120, 0]} intensity={0.4} />
            <OrbitControls ref={controls} makeDefault target={target} enableDamping={false} touches={inline ? TOUCH_TWO_FINGERS : TOUCH_DEFAULT} onStart={() => trackOnce(`orbit:${stepId}`, 'model_orbited', { step_id: stepId })} />
            <CanvasTouchAction value={inline ? 'pan-y' : 'none'} />
            <FirstFrame />
            <CameraWatch half={g.shell.skinAt(0) + 4} roof={g.shell.roof + 4} onChange={setCam} />

            <ShellLines g={g} H={H} color={get('--ink')} />
            {shown.map((s, i) => {
              const isNow = now(s.step);
              const lit = hot(s.part) || spot(s.part, 'part');
              const future = s.kind === 'future';
              const appearing = appearFor(s.part, s.step, 'part');
              const opacity = future ? (spot(s.part, 'part') ? 0.45 : 0.22) : s.kind === 'steel' && s.part !== 'floor-steel' ? 0.5 : 1;
              // boxes with nothing going on share their outlines in StillEdges
              const still = !isNow && !lit && appearing === undefined;
              if (still) stillItems.push({ s, color: s.move ? get('--move') : get('--wood-line'), opacity: opacity < 1 ? Math.min(1, opacity * 2.5) : 1 });
              return (
                <Box
                  key={i}
                  s={s}
                  color={lit ? get('--hot-fill') : get(KIND_TOKEN[s.kind])}
                  edge={lit ? get('--hot') : isNow ? get('--now') : s.move ? get('--move') : get('--wood-line')}
                  width={lit ? 2.5 : isNow ? 2 : 1}
                  opacity={opacity}
                  h={handlers}
                  appear={appearing}
                  edges={!still}
                />
              );
            })}
            <StillEdges items={stillItems} />
            {surfaces.map((s, i) => {
              const base = SURFACE_OPACITY[s.kind];
              const opacity = s.kind === 'panel' ? (now(s.step) || !seeThrough ? 0.9 : 0.14) : now(s.step) ? Math.min(1, base * 1.6) : base;
              const token = s.kind === 'panel' ? '--ply' : s.kind === 'insul' ? '--insul' : '--steel-3d';
              const lit = spot(s.part, 'part');
              return <SurfaceMesh key={i} g={g} s={s} H={H} color={lit ? get('--hot') : now(s.step) && s.kind !== 'pillar' ? get('--now-fill') : get(token)} opacity={lit ? Math.max(opacity, 0.7) : opacity} />;
            })}
            {runs.map((r) => (
              <RunMesh key={r.id} run={r} color={hot(r.id) ? get('--hot') : get(SYSTEM_TOKEN[r.system])} hot={hot(r.id) || spot(r.id, 'run', r.system)} h={handlers} appear={appearFor(r.id, r.step, 'run', r.system)} />
            ))}
            {fixtures.map((f) => (
              <FixtureMesh key={f.id} f={f} color={hot(f.id) ? get('--hot') : get(SYSTEM_TOKEN[f.system])} hot={hot(f.id) || spot(f.id, 'fixture')} h={handlers} />
            ))}
            <LabelProjector items={labels} els={labelEls} leaders={leaderEl} />
            {anchors.map((a, i) => (
              <mesh key={i} position={V(a.x, a.h, a.d)} raycast={() => null} renderOrder={2}>
                <sphereGeometry args={[now(a.step) ? 1.3 : 0.9, 16, 12]} />
                <meshBasicMaterial color={get(anchorColor.get(a.type) ?? '--muted')} depthTest={false} transparent />
              </mesh>
            ))}
          </Canvas>
          {touch && (
            <button type="button" className="fullbtn" onClick={toggleFull} aria-label={full ? 'Close full screen' : 'Full screen 3D'}>
              {full ? '✕' : '⤢'}
            </button>
          )}
          {hint && <div className="turnhint">Two fingers to turn</div>}
          <div className="sheet-tools">
            {(Object.keys(VIEWS) as ViewKey[]).map((k) => (
              <button key={k} type="button" className={view === k ? 'active' : ''} onClick={() => goTo(k)}>
                {VIEWS[k].label}
              </button>
            ))}
          </div>
          <div className="labels" aria-hidden="true">
            <svg className={`leaders ${show ? 'spot' : 'plain'}`}>
              <path ref={leaderEl} />
            </svg>
            {labels.map((l) => (
              <div
                key={l.key}
                className={`lbl ${show ? 'spot' : 'plain'}`}
                ref={(el) => {
                  if (el) labelEls.current.set(l.key, el);
                  else labelEls.current.delete(l.key);
                }}
              >
                <strong>{l.text}</strong>
                {l.sub && <span>{l.sub}</span>}
              </div>
            ))}
          </div>
          {sub !== null && subs[sub] && (
            <div className="caption" aria-live="polite">
              <span className="muted small">{sub + 1} of {subs.length}</span> {subs[sub].text}
            </div>
          )}
          {hovered && (
            <div className="model-info" role="status">
              <strong>{hovered.title}</strong>
              {hovered.spec && <span className="mono"> {hovered.spec}</span>}
              <p>
                {hovered.lines.length
                  ? hovered.lines.map(({ line }) => `${line.name}, ${usd(line.price)} per ${line.unit}`).join(' · ')
                  : 'No cost'}
              </p>
              <p className="hint">Click for store links</p>
            </div>
          )}
        </div>
        <div className={`legend buildlegend${legendOpen ? ' open' : ''}`}>
          <button type="button" className="legendtoggle" onClick={() => setLegendOpen(!legendOpen)} aria-expanded={legendOpen}>
            Legend {legendOpen ? '▴' : '▾'}
          </button>
          <div className="legenditems">
            <span><i className="sw now" /> this step</span>
            <span><i className="sw lumber" /> lumber</span>
            <span><i className="sw ply" /> plywood</span>
            <span><i className="sw metal" /> steel, aluminum</span>
            {systems.map((s) => (
              <span key={s}><i className="sw line" style={{ background: `var(${SYSTEM_TOKEN[s]})` }} /> {SYSTEM_LABEL[s]}</span>
            ))}
            {project.anchorTypes.filter((a) => anchors.some((x) => x.type === a.type)).map((a) => (
              <span key={a.type} title={a.note}><i className="dot" style={{ background: `var(${a.color})` }} /> {a.label}</span>
            ))}
            <span className="hint">← → steps · drag to turn · right-drag to pan · click a part</span>
          </div>
        </div>
      </section>

      <aside className="panel buildpanel">
        {project.problems.length > 0 && (
          <section className="problems">
            <h2>Problems in this recipe</h2>
            <ul>{project.problems.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
        )}

        {selected && (
          <section className="selcard">
            <div className="selhead">
              <h2>{selected.kind === 'run' ? 'Run' : selected.kind === 'fixture' ? 'Wire or pipe end' : 'Part'}</h2>
              <button type="button" className="x" onClick={() => setSel(null)} aria-label="Close">×</button>
            </div>
            <h3>{selected.title}</h3>
            {selected.spec && <p className="small spec">{selected.spec}</p>}
            {selected.note && <p className="sub">{selected.note}</p>}
            {selected.lines.length > 0 ? (
              <div className="linelist">
                <p className="small muted">Made from, on this build's shopping list:</p>
                {selected.lines.map(({ line, share }) => (
                  <LineRow key={line.item} line={line} share={share} onSwap={onSwap} />
                ))}
              </div>
            ) : (
              <p className="small muted">Nothing to buy for this. It is part of the van, or made from scraps.</p>
            )}
            {selected.step && stepIndex.has(selected.step) && (
              <button type="button" className="linkish" onClick={() => goStep(idx(selected.step!), 'link')}>
                Built in step {idx(selected.step) + 1}: {steps[idx(selected.step)].title}
              </button>
            )}
          </section>
        )}

        <section>
          <h2>Step {cur + 1} · {phase.name}</h2>
          <h3 className="steptitle">{step.title}</h3>
          <div className="donebar">
            <button type="button" className={`donebtn${isDone ? ' active' : ''}`} onClick={toggleDone} aria-pressed={isDone} disabled={readOnly} title={readOnly ? 'Progress is only kept on your own build' : undefined}>
              {isDone ? '✓ Done on the van' : 'Mark done'}
            </button>
            <span className="muted small">{finished} of {steps.length} steps done</span>
          </div>
          {!isDone && done.size > 0 && notReady.length > 0 && (
            <p className="warnline">Not done yet: {notReady.map((n) => steps[idx(n)].title).join(', ')}.</p>
          )}
          {step.why && <p className="why">{step.why}</p>}
          {needs.length > 0 && (
            <div className="needs">
              <span className="muted small">Done first:</span>
              {needs.map((n) => (
                <button key={n} type="button" className={`chip${done.has(n) ? ' done' : ''}`} onClick={() => goStep(idx(n), 'link')}>{done.has(n) ? '✓ ' : ''}{steps[idx(n)].title}</button>
              ))}
            </div>
          )}
          <div className="playbar">
            <button type="button" className={`play${playing ? ' on' : ''}`} onClick={togglePlay} aria-pressed={playing}>
              {playing ? '❚❚ Pause' : '▶ Play this step'}
            </button>
            <label className="inline small">
              <input type="checkbox" checked={playAll} onChange={(e) => setPlayAll(e.target.checked)} /> then keep going
            </label>
            <label className="inline small">
              <input type="checkbox" checked={readAloud} onChange={(e) => toggleReadAloud(e.target.checked)} /> Read aloud
            </label>
          </div>
          <ol className="how">
            {subs.map((x, i) => (
              <li key={i} className={sub === i ? 'on' : ''}>
                <button
                  type="button"
                  onClick={() => {
                    if (sub !== i) return goSub(i);
                    setSub(null);
                    stopSpeaking();
                  }}
                  aria-pressed={sub === i}
                >
                  {x.text}
                  {x.show?.length ? <span className="pointer" aria-hidden="true"> ◎</span> : null}
                </button>
              </li>
            ))}
          </ol>
          {stepId === 'layout' && <LayoutTable project={project} onPick={(id) => setSel(id)} />}
          {step.check && <p className="checkline"><strong>Before moving on:</strong> {step.check}</p>}
          {step.tools && <p className="small muted">Tools: {step.tools.map((id) => toolById(id)?.name ?? id).join(', ')} · <a href="#tools">all tools</a></p>}
          {step.hours ? <p className="small muted">About {step.hours} hours.</p> : null}
          {unlocks.length > 0 && (
            <div className="needs">
              <span className="muted small">Lets you do:</span>
              {unlocks.map((s) => (
                <button key={s.id} type="button" className="chip" onClick={() => goStep(idx(s.id), 'link')}>{s.title}</button>
              ))}
            </div>
          )}
        </section>

        {stepThings.length > 0 && (
          <section>
            <h2>In this step</h2>
            <div className="chips">
              {stepThings.map(({ id, d }) => (
                <button key={id} type="button" className={`chip${sel === id ? ' on' : ''}`} onClick={() => setSel(id)} onPointerEnter={() => setHover(id)} onPointerLeave={() => setHover(null)}>
                  {d!.title}
                </button>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2>Buy for this step</h2>
          {stepLines.length ? (
            <div className="linelist">
              {stepLines.map((l) => (
                <LineRow key={l.item} line={l} onSwap={onSwap} />
              ))}
            </div>
          ) : (
            <p className="sub">Nothing new to buy.</p>
          )}
          <dl className="runtotal">
            <div><dt>This step</dt><dd>{usd(project.totals.byStep.get(stepId) ?? 0)}</dd></div>
            <div><dt>Through this step</dt><dd>{usd(spentThrough)}</dd></div>
            <div><dt>Whole build</dt><dd>{usd(project.totals.now)}</dd></div>
          </dl>
        </section>

        <section>
          <h2>Show</h2>
          <div className="layers">
            <label><input type="checkbox" checked={seeThrough} onChange={(e) => setSeeThrough(e.target.checked)} /> See inside the walls</label>
            <label><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Only this step</label>
            <label><input type="checkbox" checked={showAnchors} onChange={(e) => setShowAnchors(e.target.checked)} /> All fastening points</label>
            <label><input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} /> Slab and drawer out</label>
          </div>
          {/* only a bed with something that moves gets the slider */}
          {project.solids.some((s) => s.move) && (
            <div className="slider">
              <button type="button" className={t === 0 ? 'active' : ''} onClick={() => moveBunk(0)}>Bunk down</button>
              <input type="range" min={0} max={1} step={0.01} value={t} onChange={(e) => moveBunk(Number(e.target.value))} aria-label="Bunk position between sleep and raised" />
              <button type="button" className={t === 1 ? 'active' : ''} onClick={() => moveBunk(1)}>Up</button>
            </div>
          )}
        </section>
      </aside>

      <div className="stepnav" role="group" aria-label="Step navigation">
        <button type="button" onClick={() => goStep(cur - 1, 'arrow')} disabled={cur === 0}>‹ Back</button>
        <button type="button" className={`stepnav-done${isDone ? ' active' : ''}`} onClick={toggleDone} aria-pressed={isDone} disabled={readOnly} title={readOnly ? 'Progress is only kept on your own build' : undefined}>
          {isDone ? '✓ Done on the van' : 'Mark done'}
        </button>
        <button type="button" onClick={() => goStep(cur + 1, 'arrow')} disabled={cur === steps.length - 1}>Next ›</button>
      </div>
    </div>
  );
}
