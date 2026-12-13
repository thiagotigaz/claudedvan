import { useMemo, type ReactNode, type RefObject } from 'react';
import type { Anchor, Fixture, Mover, Run, Solid, Surface } from '../engine/types';
import type { Geo } from '../model/derive';
import { Box, FixtureMesh, LabelProjector, MoverGroup, RunMesh, ShellLines, StillEdges, SurfaceMesh, V, type Handlers } from './Scene';
import type { StillItem } from './stillEdges';
import type { TagPoint } from './stepLabels';
import { KIND_TOKEN, SYSTEM_TOKEN } from './tokens';

/** What a step puts in the canvas: the shell outline, boxes, surfaces, runs, fixtures, fastening points and
 *  the name tags. It lives in the 3D chunk with `Build3D`, which keeps the canvas, lights and controls. */

const SURFACE_OPACITY = { steel: 0.07, pillar: 0.55, insul: 0.4, panel: 0.9 } as const;

export interface StepMeshesProps {
  get: (token: string) => string;
  g: Geo;
  H: number;
  /** how far the shell outline reaches along the van: the shell length, or further under a rack or bench that overhangs it */
  end: number;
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

export function StepMeshes({
  get, g, H, end, handlers, shown, movers, fractions, surfaces, runs, fixtures, anchors, now, hot, spot, appearFor, seeThrough, anchorColor, labels, labelEls, leaderEl,
}: StepMeshesProps) {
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
    <>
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
    </>
  );
}
