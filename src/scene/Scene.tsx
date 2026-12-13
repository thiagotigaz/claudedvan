import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';
import { pageReady } from '../analytics';
import type { Geo } from '../model/derive';
import { groupStillEdges, type StillItem } from './stillEdges';
import type { Fixture, Mover, Pt, Run, Solid, Surface } from '../engine/types';
import { easeToward, isTap, smooth } from '../engine/movers';

/** Three.js coordinates: x across (passenger +), y up, z toward the rear doors. So z = -d. */
export const V = (x: number, h: number, d: number) => new THREE.Vector3(x, h, -d);

/** Colour tokens and labels (`KIND_TOKEN`, `SYSTEM_TOKEN`, `SYSTEM_LABEL`, `useTokens`) are in `tokens.ts`, free of three.js. */

type Pick = (e: ThreeEvent<PointerEvent | MouseEvent>) => void;
export interface Handlers {
  over: (id: string) => Pick;
  out: () => void;
  click: (id: string) => Pick;
  /** a tap on a box that slides with this mover: flip it open or closed */
  slide?: (moverId: string) => void;
}

const canHover = () => typeof matchMedia === 'function' && matchMedia('(hover: hover)').matches;
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Seconds a moving part takes to go all the way out or back. */
const SLIDE_SECONDS = 0.4;

/**
 * The boxes of one moving part, drawn closed. The group moves by `travel × fraction`: it eases toward
 * `target` (0 closed, 1 open) and asks for frames only while it is on the way. A mount does not animate.
 */
export function MoverGroup({ travel, target, children }: { travel: Mover['travel']; target: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const cur = useRef(target);
  const invalidate = useThree((st) => st.invalidate);
  const { x = 0, h = 0, d = 0 } = travel;
  const place = (p: number) => ref.current?.position.copy(V(x, h, d)).multiplyScalar(smooth(p));
  useLayoutEffect(() => {
    place(cur.current);
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [x, h, d]);
  useEffect(() => {
    invalidate();
  }, [target, invalidate]);
  useFrame((_, delta) => {
    if (cur.current === target) return;
    // after an idle spell `delta` is the whole wait: cap it so the first frame doesn't jump to the end
    cur.current = reducedMotion() ? target : easeToward(cur.current, target, Math.min(delta, 0.05), SLIDE_SECONDS);
    place(cur.current);
    if (cur.current !== target) invalidate();
  });
  return <group ref={ref}>{children}</group>;
}

/** 0 to 1 over `ms`, starting at `t0` (a performance.now() time), eased. Keeps frames coming while it runs. */
function useAppear(t0: number | undefined, ms: number, apply: (e: number) => void) {
  const invalidate = useThree((st) => st.invalidate);
  useEffect(() => {
    if (t0) invalidate();
  }, [t0, invalidate]);
  useFrame(() => {
    if (!t0) return;
    const t = Math.min(1, Math.max(0, (performance.now() - t0) / ms));
    apply(1 - (1 - t) ** 3);
    if (t < 1) invalidate();
  });
}

/** How far a part drops from when it appears. */
const DROP = 30;

export function Box({ s, color, edge, width, opacity, h, appear, edges = true }: { s: Solid; color: string; edge: string; width: number; opacity: number; h: Handlers; appear?: number; edges?: boolean }) {
  const c = V((s.x0 + s.x1) / 2, (s.h0 + s.h1) / 2, (s.d0 + s.d1) / 2);
  const see = opacity < 1;
  const ref = useRef<THREE.Mesh>(null);
  const dom = useThree((st) => st.gl.domElement);
  useAppear(appear, 900, (e) => {
    if (ref.current) ref.current.position.y = c.y + (1 - e) * DROP;
  });
  const over = h.over(s.part);
  const click = h.click(s.part);
  const slides = s.mover !== undefined && h.slide !== undefined;
  return (
    <mesh
      ref={ref}
      position={c}
      onPointerOver={(e) => {
        over(e);
        if (slides && canHover()) dom.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        h.out();
        if (slides) dom.style.cursor = '';
      }}
      onClick={(e) => {
        click(e);
        // a drag that turned the model ends in a click too: only a tap slides
        if (s.mover !== undefined && isTap(e.delta)) h.slide?.(s.mover);
      }}
    >
      <boxGeometry args={[s.x1 - s.x0, s.h1 - s.h0, s.d1 - s.d0]} />
      <meshStandardMaterial color={color} roughness={0.85} transparent={see} opacity={opacity} depthWrite={!see} />
      {edges && <Edges color={edge} lineWidth={width} transparent={see} opacity={see ? Math.min(1, opacity * 2.5) : 1} />}
    </mesh>
  );
}

/**
 * Outlines of boxes that are standing still, merged into one LineSegments per colour and opacity,
 * so they cost a few draw calls instead of one each. Not pickable: the box meshes take the pointer.
 */
export function StillEdges({ items }: { items: StillItem[] }) {
  // `items` is a new array every render; rebuild only when what it draws changes
  const sig = items.map((i) => `${i.color}|${i.opacity}|${i.s.x0},${i.s.x1},${i.s.h0},${i.s.h1},${i.s.d0},${i.s.d1}`).join(';');
  const lines = useMemo(() => {
    void sig;
    return groupStillEdges(items).map((g) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(g.positions, 3));
      const mat = new THREE.LineBasicMaterial({ color: g.color, transparent: g.opacity < 1, opacity: g.opacity });
      const obj = new THREE.LineSegments(geo, mat);
      obj.raycast = () => null;
      return obj;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  useEffect(
    () => () =>
      lines.forEach((l) => {
        l.geometry.dispose();
        (l.material as THREE.Material).dispose();
      }),
    [lines],
  );
  return (
    <group>
      {lines.map((obj, i) => (
        <primitive key={i} object={obj} />
      ))}
    </group>
  );
}

/** A wall ribbon that follows the body curve, or a flat ceiling sheet when side is 0. Not clickable: you look through it. */
export function SurfaceMesh({ g, s, H, color, opacity }: { g: Geo; s: Surface; H: number; color: string; opacity: number }) {
  const geom = useMemo(() => {
    const pos: number[] = [];
    const quad = (a0: THREE.Vector3, a1: THREE.Vector3, b0: THREE.Vector3, b1: THREE.Vector3) =>
      pos.push(...a0.toArray(), ...b0.toArray(), ...a1.toArray(), ...a1.toArray(), ...b0.toArray(), ...b1.toArray());
    // Faces point into the van. Seen from outside they are culled, so the near wall and the
    // ceiling vanish and you look straight in, like a dollhouse.
    if (s.side === 0) {
      const w = g.halfAt(H) + Math.max(0, s.offset);
      const y = H + s.offset;
      quad(V(w, y, s.d0), V(w, y, s.d1), V(-w, y, s.d0), V(-w, y, s.d1));
    } else {
      const steps = Math.max(2, Math.ceil((s.h1 - s.h0) / 1.5));
      const x = (h: number) => s.side * (g.halfAt(Math.max(0, Math.min(h, H))) + s.offset);
      for (let i = 0; i < steps; i++) {
        let ha = s.h0 + ((s.h1 - s.h0) * i) / steps;
        let hb = s.h0 + ((s.h1 - s.h0) * (i + 1)) / steps;
        if (s.side < 0) [ha, hb] = [hb, ha];
        quad(V(x(ha), ha, s.d0), V(x(ha), ha, s.d1), V(x(hb), hb, s.d0), V(x(hb), hb, s.d1));
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    return geo;
  }, [g, s, H]);
  useEffect(() => () => geom.dispose(), [geom]);
  return (
    <mesh geometry={geom} raycast={() => null} renderOrder={1}>
      <meshStandardMaterial color={color} transparent={opacity < 1} opacity={opacity} side={THREE.FrontSide} depthWrite={opacity >= 1} />
    </mesh>
  );
}

const tubeFor = (pts: Pt[], r: number) => {
  const path = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(V(...pts[i - 1]), V(...pts[i])));
  return new THREE.TubeGeometry(path, Math.max(8, pts.length * 3), r, 6, false);
};

export function RunMesh({ run, color, hot, h, appear }: { run: Run; color: string; hot: boolean; h: Handlers; appear?: number }) {
  const r = run.system === 'main' ? 0.45 : run.system === 'fill' ? 0.6 : 0.28;
  const geom = useMemo(() => tubeFor(run.pts, hot ? r * 1.8 : r), [run, hot, r]);
  useEffect(() => () => geom.dispose(), [geom]);
  // a wire being pulled: the tube grows from the bay to its end
  useAppear(appear, 1600, (e) => {
    const n = geom.index ? geom.index.count : geom.attributes.position.count;
    geom.setDrawRange(0, e >= 1 ? Infinity : Math.floor((n * e) / 6) * 6);
  });
  return (
    <mesh geometry={geom} onPointerOver={h.over(run.id)} onPointerOut={h.out} onClick={h.click(run.id)}>
      <meshStandardMaterial color={color} roughness={0.5} emissive={hot ? color : '#000000'} emissiveIntensity={hot ? 0.4 : 0} />
    </mesh>
  );
}

export function FixtureMesh({ f, color, hot, h }: { f: Fixture; color: string; hot: boolean; h: Handlers }) {
  const s = hot ? 3 : 2;
  return (
    <mesh position={V(f.x, f.h, f.d)} onPointerOver={h.over(f.id)} onPointerOut={h.out} onClick={h.click(f.id)}>
      <boxGeometry args={[s, s, s]} />
      <meshStandardMaterial color={color} roughness={0.4} />
      <Edges color={hot ? '#000000' : color} />
    </mesh>
  );
}

/** Pixels kept between two name tags, and how far a tag moves before it gets a leader line. */
const TAG_GAP = 3;
const LEADER_AT = 12;

/**
 * Moves plain HTML name tags (rendered outside the canvas) to where their 3D points land on
 * screen, every frame. Tags behind the camera are hidden. A tag sits just above its point; when
 * it would cover another tag it moves down below it, and a leader line in `leaders` (an SVG
 * path under the tags) joins it back to its point.
 */
export function LabelProjector({ items, els, leaders }: { items: { key: string; at: THREE.Vector3 }[]; els: React.RefObject<Map<string, HTMLElement>>; leaders?: React.RefObject<SVGPathElement | null> }) {
  const invalidate = useThree((st) => st.invalidate);
  useEffect(() => invalidate(), [items, invalidate]);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    // project and measure everything before moving anything, so the page lays out once
    const tags: { el: HTMLElement; x: number; y: number; w: number; h: number; top: number }[] = [];
    const off: HTMLElement[] = [];
    for (const it of items) {
      const el = els.current?.get(it.key);
      if (!el) continue;
      v.copy(it.at).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) {
        off.push(el);
        continue;
      }
      const x = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      const h = el.offsetHeight;
      tags.push({ el, x, y, w: el.offsetWidth, h, top: y - h });
    }
    // top to bottom: a tag that lands on one already placed moves down below it
    tags.sort((a, b) => a.top - b.top);
    for (let i = 0; i < tags.length; i++) {
      const t = tags[i];
      for (let moved = true; moved; ) {
        moved = false;
        for (let j = 0; j < i; j++) {
          const o = tags[j];
          const across = Math.abs(t.x - o.x) < (t.w + o.w) / 2 + TAG_GAP;
          if (across && t.top < o.top + o.h + TAG_GAP && o.top < t.top + t.h + TAG_GAP) {
            t.top = o.top + o.h + TAG_GAP;
            moved = true;
          }
        }
      }
    }
    let d = '';
    for (const el of off) el.style.visibility = 'hidden';
    for (const t of tags) {
      t.el.style.visibility = 'visible';
      t.el.style.transform = `translate(${t.x - t.w / 2}px, ${t.top}px)`;
      if (t.top - (t.y - t.h) > LEADER_AT) d += `M${t.x} ${t.y}V${t.top}M${t.x - 2} ${t.y}a2 2 0 1 0 4 0a2 2 0 1 0 -4 0`;
    }
    leaders?.current?.setAttribute('d', d);
  });
  return null;
}

/** Tells analytics the 3D drew its first frame, so gtag.js can start loading. */
export function FirstFrame() {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    pageReady();
  });
  return null;
}

/** Which side of the van the camera is on, so the wall layers on that side can step aside. */
export function CameraWatch({ half, roof, onChange }: { half: number; roof: number; onChange: (v: { side: -1 | 0 | 1; above: boolean }) => void }) {
  const last = useRef('');
  useFrame(({ camera }) => {
    const side = camera.position.x > half ? 1 : camera.position.x < -half ? -1 : 0;
    const above = camera.position.y > roof;
    const key = `${side}${above}`;
    if (key !== last.current) {
      last.current = key;
      onChange({ side, above });
    }
  });
  return null;
}

/** Outline of the van body: the wall profile at the rear doors and where the build stops. */
export function ShellLines({ g, H, color, end }: { g: Geo; H: number; color: string; end: number }) {
  const L = g.shell.length;
  const lines = useMemo(() => {
    const profile = (d: number) => {
      const pts: THREE.Vector3[] = [];
      for (let h = 0; h <= H; h += 2) pts.push(V(-g.halfAt(h), h, d));
      pts.push(V(-g.halfAt(H), H, d), V(g.halfAt(H), H, d));
      for (let h = H; h >= 0; h -= 2) pts.push(V(g.halfAt(h), h, d));
      pts.push(V(g.halfAt(0), 0, d), V(-g.halfAt(0), 0, d));
      return pts;
    };
    const along = (from: number, to: number) => [0, H].flatMap((h) => [-1, 1].map((s) => [V(s * g.halfAt(h), h, from), V(s * g.halfAt(h), h, to)]));
    const line = (pts: THREE.Vector3[], mat: THREE.Material) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
      l.computeLineDistances();
      return l;
    };
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.4 });
    // where a box overhangs the shell (the roof rack, the bench), the outline carries on, fainter and dashed
    const dash = new THREE.LineDashedMaterial({ color, transparent: true, opacity: 0.25, dashSize: 4, gapSize: 3 });
    const all = [profile(0), profile(L), ...along(0, L)].map((pts) => line(pts, mat));
    if (end > L) all.push(...[profile(end), ...along(L, end)].map((pts) => line(pts, dash)));
    return { all, mats: [mat, dash] };
  }, [g, H, L, end, color]);
  useEffect(
    () => () => {
      lines.all.forEach((l) => l.geometry.dispose());
      lines.mats.forEach((m) => m.dispose());
    },
    [lines],
  );
  return (
    <group>
      {lines.all.map((obj, i) => (
        <primitive key={i} object={obj} />
      ))}
    </group>
  );
}
