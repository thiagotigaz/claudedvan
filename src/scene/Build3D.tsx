import { useEffect, useMemo, useRef, type ComponentRef, type MutableRefObject, type ReactNode, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Anchor, Fixture, Mover, Run, Solid, Surface } from '../engine/types';
import type { Geo } from '../model/derive';
import { markTiming, orbitEnd, orbitFrame, orbitStart, trackOnce } from '../analytics';
import { Box, CameraWatch, FirstFrame, FixtureMesh, LabelProjector, MoverGroup, RunMesh, ShellLines, StillEdges, SurfaceMesh, V, type Handlers } from './Scene';
import type { StillItem } from './stillEdges';
import { KIND_TOKEN, SYSTEM_TOKEN } from './tokens';
import { MAX_DISTANCE, MIN_DISTANCE, PAN_SPEED, PINCH_SPEED } from './zoom';

/** The 3D half of the Build page: the canvas and everything in it. It is its own chunk (PF-04), so the
 *  step text can show before three.js has downloaded. `BuildPage` keeps the state and passes it in. */

export type Controls = ComponentRef<typeof OrbitControls>;

/** A name tag's anchor in model coordinates (x across, h up, d along the van). `V` turns it into three.js space. */
export interface TagPoint {
  key: string;
  at: { x: number; h: number; d: number };
  text: string;
  sub?: string;
}

const SURFACE_OPACITY = { steel: 0.07, pillar: 0.55, insul: 0.4, panel: 0.9 } as const;

// OrbitControls reads these on every touch. The first is its own default; the second leaves one finger
// to the page (no action) and lets two fingers turn and zoom. Both are always passed, so a switch back
// to the default can't be missed.
const TOUCH_DEFAULT = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
const TOUCH_TWO_FINGERS = { ONE: null as unknown as THREE.TOUCH, TWO: THREE.TOUCH.DOLLY_ROTATE };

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

/** Field timings from inside the canvas: the first frame, and the frames drawn while the model is turned
 *  (the window itself lives in analytics.ts). */
function FieldTimings({ stepIndex }: { stepIndex: MutableRefObject<number> }) {
  useFrame(({ gl }) => {
    markTiming('first_3d');
    orbitFrame(gl.info.render.calls, stepIndex.current);
  });
  return null;
}

export interface Build3DProps {
  /** where the camera starts: read when the canvas mounts, so a view picked while this loaded still applies */
  camPos: [number, number, number];
  get: (token: string) => string;
  controls: RefObject<Controls | null>;
  inline: boolean;
  stepId: string;
  /** 1-based, like `build_step_viewed`'s step_index */
  stepIndex: number;
  setCam: (v: { side: -1 | 0 | 1; above: boolean }) => void;
  g: Geo;
  H: number;
  /** how far the shell outline reaches along the van: the shell length, or further under a rack or bench that overhangs it */
  end: number;
  onPointerMissed: () => void;
  handlers: Handlers;
  shown: Solid[];
  /** the moving parts of the build, and how far open each is (0 to 1; a missing id is closed) */
  movers: Mover[];
  fractions: Record<string, number>;
  surfaces: Surface[];
  runs: Run[];
  fixtures: Fixture[];
  anchors: Anchor[];
  now: (step: string) => boolean;
  hot: (id: string) => boolean;
  spot: (id: string, kind: 'part' | 'run' | 'fixture' | 'anchor', extra?: string) => boolean;
  appearFor: (id: string, step: string, kind: 'part' | 'run' | 'fixture', extra?: string) => number | undefined;
  seeThrough: boolean;
  anchorColor: Map<string, string>;
  labels: TagPoint[];
  labelEls: RefObject<Map<string, HTMLElement>>;
  leaderEl: RefObject<SVGPathElement | null>;
}

export function Build3D({
  camPos, get, controls, inline, stepId, stepIndex, setCam, g, H, end, onPointerMissed, handlers, shown, movers, fractions, surfaces, runs, fixtures, anchors,
  now, hot, spot, appearFor, seeThrough, anchorColor, labels, labelEls, leaderEl,
}: Build3DProps) {
  const stepRef = useRef(stepIndex);
  useEffect(() => {
    stepRef.current = stepIndex;
  }, [stepIndex]);
  const onOrbitStart = () => {
    trackOnce(`orbit:${stepId}`, 'model_orbited', { step_id: stepId });
    orbitStart();
  };
  const L = g.shell.length;
  const target = useMemo(() => V(0, 30, L / 2), [L]);
  const items = useMemo(() => labels.map((l) => ({ key: l.key, at: V(l.at.x, l.at.h, l.at.d) })), [labels]);
  // Boxes with no mover are drawn as they always were. The boxes of a mover go in that mover's group, with
  // their own merged outlines inside it, so the outlines travel with the boxes.
  const stillItems: StillItem[] = [];
  const looseBoxes: ReactNode[] = [];
  const moverBoxes = new Map<string, ReactNode[]>();
  const moverStill = new Map<string, StillItem[]>();
  shown.forEach((s, i) => {
    const isNow = now(s.step);
    const lit = hot(s.part) || spot(s.part, 'part');
    const future = s.kind === 'future';
    const appearing = appearFor(s.part, s.step, 'part');
    const opacity = future ? (spot(s.part, 'part') ? 0.45 : 0.22) : s.kind === 'steel' && s.part !== 'floor-steel' ? 0.5 : 1;
    // boxes with nothing going on share their outlines in StillEdges
    const still = !isNow && !lit && appearing === undefined;
    if (still) {
      const item: StillItem = { s, color: s.move ? get('--move') : get('--wood-line'), opacity: opacity < 1 ? Math.min(1, opacity * 2.5) : 1 };
      if (s.mover === undefined) stillItems.push(item);
      else moverStill.set(s.mover, [...(moverStill.get(s.mover) ?? []), item]);
    }
    const box = (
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
    if (s.mover === undefined) looseBoxes.push(box);
    else moverBoxes.set(s.mover, [...(moverBoxes.get(s.mover) ?? []), box]);
  });

  return (
    <Canvas frameloop="demand" camera={{ position: camPos, fov: 40, near: 1, far: 3000 }} gl={{ antialias: true, preserveDrawingBuffer: true }} onPointerMissed={onPointerMissed}>
      <color attach="background" args={[get('--surface')]} />
      <hemisphereLight args={['#ffffff', '#8a8378', 1.6]} />
      <directionalLight position={[60, 140, 80]} intensity={1.3} />
      <directionalLight position={[-80, 60, -120]} intensity={0.5} />
      <directionalLight position={[0, -120, 0]} intensity={0.4} />
      <OrbitControls
        ref={controls}
        makeDefault
        target={target}
        enableDamping={false}
        // the wheel is handled by the Build page (zoom.ts); pinch still goes through OrbitControls
        zoomSpeed={PINCH_SPEED}
        panSpeed={PAN_SPEED}
        minDistance={MIN_DISTANCE}
        maxDistance={MAX_DISTANCE}
        touches={inline ? TOUCH_TWO_FINGERS : TOUCH_DEFAULT} onStart={onOrbitStart} onEnd={orbitEnd} />
      <CanvasTouchAction value={inline ? 'pan-y' : 'none'} />
      <FirstFrame />
      <FieldTimings stepIndex={stepRef} />
      <CameraWatch half={g.shell.skinAt(0) + 4} roof={g.shell.roof + 4} onChange={setCam} />

      <ShellLines g={g} H={H} end={end} color={get('--ink')} />
      {looseBoxes}
      <StillEdges items={stillItems} />
      {[...moverBoxes].map(([id, boxes]) => {
        const m = movers.find((x) => x.id === id);
        // a mover no module declares is a compose problem; draw its boxes where they are
        if (!m) return <group key={id}>{boxes}</group>;
        return (
          <MoverGroup key={id} travel={m.travel} target={fractions[id] ?? 0}>
            {boxes}
            <StillEdges items={moverStill.get(id) ?? []} />
          </MoverGroup>
        );
      })}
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
      <LabelProjector items={items} els={labelEls} leaders={leaderEl} />
      {anchors.map((a, i) => (
        <mesh key={i} position={V(a.x, a.h, a.d)} raycast={() => null} renderOrder={2}>
          <sphereGeometry args={[now(a.step) ? 1.3 : 0.9, 16, 12]} />
          <meshBasicMaterial color={get(anchorColor.get(a.type) ?? '--muted')} depthTest={false} transparent />
        </mesh>
      ))}
    </Canvas>
  );
}
