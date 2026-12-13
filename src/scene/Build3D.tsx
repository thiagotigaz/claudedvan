import { useEffect, useMemo, useRef, type ComponentRef, type MutableRefObject, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Anchor, Fixture, Mover, Run, Solid, Surface } from '../engine/types';
import type { Geo } from '../model/derive';
import { markTiming, orbitEnd, orbitFrame, orbitStart, trackOnce } from '../analytics';
import { CameraWatch, FirstFrame, V, type Handlers } from './Scene';
import { StepMeshes } from './StepMeshes';
import type { TagPoint } from './stepLabels';
import { MAX_DISTANCE, MIN_DISTANCE, PAN_SPEED, PINCH_SPEED } from './zoom';

/** The 3D half of the Build page: the canvas and everything in it. It is its own chunk (PF-04), so the
 *  step text can show before three.js has downloaded. `BuildPage` keeps the state and passes it in.
 *  The step's meshes are in `StepMeshes`; this file keeps the canvas, lights, controls, touch and timing. */

export type Controls = ComponentRef<typeof OrbitControls>;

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

      <StepMeshes
        get={get}
        g={g}
        H={H}
        end={end}
        handlers={handlers}
        shown={shown}
        movers={movers}
        fractions={fractions}
        surfaces={surfaces}
        runs={runs}
        fixtures={fixtures}
        anchors={anchors}
        now={now}
        hot={hot}
        spot={spot}
        appearFor={appearFor}
        seeThrough={seeThrough}
        anchorColor={anchorColor}
        labels={labels}
        labelEls={labelEls}
        leaderEl={leaderEl}
      />
    </Canvas>
  );
}
