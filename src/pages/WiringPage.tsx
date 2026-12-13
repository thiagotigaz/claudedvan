import { useRef, type MouseEvent } from 'react';
import type { Project } from '../engine/compose';
import { OneLineView, isEmptyOneLine, openPart, wiringSections, type PartTarget, type WiringSection } from '../components/OneLine';
import { WiringDiagram } from '../components/WiringDiagram';
import { track, wiringViewedParams } from '../analytics';

const SEGMENT: Record<WiringSection, string> = { '12v': '12 V', charging: 'Charging', '120v': '120 V' };

/**
 * A tap on the drawing: open that part of the cards and count it as `from: 'diagram'`. The section goes into `sent`
 * first, so the row that opens does not also count as a `list` view.
 */
export function tapDiagram(target: PartTarget, sent: Set<WiringSection>, doc: Document = document): void {
  sent.add(target.section);
  openPart(target, doc);
  track('wiring_viewed', wiringViewedParams(target.section, 'diagram'));
}

/**
 * The one-line diagram of the build (docs/specs/wiring-and-safety.md §9): the 12 V, Charging and 120 V parts,
 * one tap-to-open row per circuit. Reads `project.circuits` and `project.checks`; it never imports three.js.
 */
export function WiringPage({ project }: { project: Project }) {
  const sent = useRef(new Set<WiringSection>());
  const oneLine = project.circuits;
  const electrical = project.checks.filter((c) => c.group === 'electrical');
  const fails = electrical.filter((c) => c.status === 'fail').length;
  const warns = electrical.filter((c) => c.status === 'warn').length;

  if (isEmptyOneLine(oneLine)) {
    return (
      <main className="page wiring">
        <h1>Wiring</h1>
        <p className="lede">No wiring in this build. Pick Electrical rough-in on Setup.</p>
      </main>
    );
  }

  const sections = wiringSections(oneLine);
  const station = project.power.find((p) => p.kind === 'station')?.label;
  /** A segment tapped always counts; a row opened counts once per section per visit. */
  const view = (s: WiringSection, once: boolean) => {
    if (once) {
      if (sent.current.has(s)) return;
      sent.current.add(s);
    }
    track('wiring_viewed', wiringViewedParams(s, 'list'));
  };
  const jump = (e: MouseEvent, s: WiringSection) => {
    // The page address is the route, so scroll to the section instead of changing the hash.
    e.preventDefault();
    document.getElementById(`wiring-${s}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    view(s, false);
  };

  return (
    <main className="page wiring">
      <h1>Wiring</h1>
      <p className="lede">
        Every circuit of the build, from the battery out. Tap a row for what to write on both ends of the wire, where it runs and the step that pulls it.
      </p>
      <WiringDiagram oneLine={oneLine} power={project.power} onTap={(t) => tapDiagram(t, sent.current)} />
      <nav className="wseg" aria-label="Wiring sections">
        {sections.map((s) => (
          <a key={s} href="#wiring" onClick={(e) => jump(e, s)}>{SEGMENT[s]}</a>
        ))}
      </nav>
      <p className="small">
        <a className={`wchecks ${fails ? 'fail' : warns ? 'warn' : 'ok'}`} href="#setup">
          Electrical checks: {fails ? `${fails} fail` : warns ? `${warns} to review` : 'all pass'} ›
        </a>
      </p>
      <OneLineView oneLine={oneLine} station={station} onOpen={(s) => view(s, true)} />
    </main>
  );
}
