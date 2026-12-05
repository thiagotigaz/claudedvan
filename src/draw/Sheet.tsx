import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { startView } from './startView';

/** A rectangle in SVG coordinates (inches, y pointing down). */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Grow `b` so it has the container's aspect ratio, keeping it centered. */
function fitTo(b: Box, size: { w: number; h: number }): Box {
  const aspect = size.w / size.h;
  if (b.w / b.h > aspect) {
    const h = b.w / aspect;
    return { x: b.x, y: b.y - (h - b.h) / 2, w: b.w, h };
  }
  const w = b.h * aspect;
  return { x: b.x - (w - b.w) / 2, y: b.y, w, h: b.h };
}

const BAR_STEPS = [1, 3, 6, 12, 24, 48];

const PHONE = '(max-width: 700px)';

interface Pt {
  x: number;
  y: number;
}

/**
 * A drawing surface in real inches. Wheel or pinch to zoom, drag to pan, double-click to fit.
 * Strokes keep a constant screen width; text is sized in inches so it grows as you zoom in.
 *
 * On a phone, with `minText` (the smallest text height in inches, ScaleCtx applied) it opens zoomed
 * until that text is readable, centred on `focus`. One finger scrolls the page; two pinch and pan.
 */
export function Sheet({ bounds, minText, focus, children }: { bounds: Box; minText?: number; focus?: Pt; children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1200, h: 800 });
  const [measured, setMeasured] = useState(false);
  const [view, setView] = useState<Box | null>(null);

  useLayoutEffect(() => {
    const el = wrap.current!;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        setSize({ w: width, h: height });
        setMeasured(true);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = useMemo(() => fitTo(bounds, size), [bounds.x, bounds.y, bounds.w, bounds.h, size.w, size.h]);
  const fitRef = useRef(fit);
  fitRef.current = fit;

  // Phone: open zoomed to readable text, once, after the first real size (not the 1200x800 default).
  const startProps = useRef({ minText, focus });
  startProps.current = { minText, focus };
  const started = useRef(false);
  useLayoutEffect(() => {
    if (!measured || started.current) return;
    started.current = true;
    const { minText: mt, focus: fc } = startProps.current;
    if (!mt || !window.matchMedia?.(PHONE).matches) return;
    setView(startView(fitRef.current, size, mt, fc));
  }, [measured]);

  // Keep a zoomed view's aspect matched to the container.
  const vb: Box = view ? { ...view, h: (view.w * size.h) / size.w } : fit;
  const ppi = size.w / vb.w;

  const zoomBy = (k: number, fx = 0.5, fy = 0.5) =>
    setView((prev) => {
      const f = fitRef.current;
      const cur = prev ?? f;
      const w = clamp(cur.w * k, f.w / 60, f.w * 1.25);
      const h = (w * f.h) / f.w;
      return { x: cur.x + (cur.w - w) * fx, y: cur.y + (cur.h - h) * fy, w, h };
    });

  useEffect(() => {
    const el = wrap.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const k = Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0018));
      zoomBy(k, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // A second finger must not become a page scroll. One finger is left to the browser (it scrolls the page).
  useEffect(() => {
    const el = wrap.current!;
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1 && e.cancelable) e.preventDefault();
    };
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => el.removeEventListener('touchmove', onTouchMove);
  }, []);

  // Mouse and pen: one-pointer drag. Touch: nothing for one finger; two fingers pinch and pan together.
  const drag = useRef<Pt | null>(null);
  const touches = useRef(new Map<number, Pt>());
  const pinch = useRef<{ dist: number; mid: Pt } | null>(null);

  const pair = (): [Pt, Pt] | null => {
    const [a, b] = [...touches.current.values()];
    return a && b ? [a, b] : null;
  };
  const measure = ([a, b]: [Pt, Pt]) => ({
    dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
  });

  const onPointerDown = (e: React.PointerEvent) => {
    const el = e.currentTarget as Element;
    if (e.pointerType === 'touch') {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const two = pair();
      if (two) {
        pinch.current = measure(two);
        for (const id of touches.current.keys()) {
          try {
            el.setPointerCapture(id);
          } catch {
            /* the pointer is already gone */
          }
        }
      }
      return;
    }
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY };
    el.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') {
      if (!touches.current.has(e.pointerId)) return;
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const two = pair();
      const last = pinch.current;
      if (!two || !last) return;
      const now = measure(two);
      pinch.current = now;
      const r = wrap.current!.getBoundingClientRect();
      setView((prev) => {
        const f = fitRef.current;
        const cur = prev ?? f;
        const w = clamp((cur.w * last.dist) / now.dist, f.w / 60, f.w * 1.25);
        const h = (w * f.h) / f.w;
        // the point of the drawing that was under the old midpoint stays under the new one
        const wx = cur.x + ((last.mid.x - r.left) / r.width) * cur.w;
        const wy = cur.y + ((last.mid.y - r.top) / r.height) * cur.h;
        return { x: wx - ((now.mid.x - r.left) / r.width) * w, y: wy - ((now.mid.y - r.top) / r.height) * h, w, h };
      });
      return;
    }
    if (!drag.current) return;
    const dx = (e.clientX - drag.current.x) / ppi;
    const dy = (e.clientY - drag.current.y) / ppi;
    drag.current = { x: e.clientX, y: e.clientY };
    setView((prev) => {
      const cur = prev ?? fitRef.current;
      return { ...cur, x: cur.x - dx, y: cur.y - dy };
    });
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') {
      touches.current.delete(e.pointerId);
      if (touches.current.size < 2) pinch.current = null;
      return;
    }
    drag.current = null;
  };

  const bar = [...BAR_STEPS].reverse().find((s) => s * ppi <= 160) ?? 1;
  const fine = ppi >= 9;

  return (
    <div
      className="sheet"
      ref={wrap}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={() => setView(null)}
    >
      <svg viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="grid-1" width="1" height="1" patternUnits="userSpaceOnUse">
            <path d="M1 0H0V1" className="grid-fine" />
          </pattern>
          <pattern id="grid-12" width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M12 0H0V12" className="grid-foot" />
          </pattern>
        </defs>
        {fine && <rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} fill="url(#grid-1)" />}
        <rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} fill="url(#grid-12)" />
        {children}
      </svg>
      <div className="sheet-tools" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={() => zoomBy(1 / 1.4)} aria-label="Zoom in">+</button>
        <button type="button" onClick={() => zoomBy(1.4)} aria-label="Zoom out">−</button>
        <button type="button" onClick={() => setView(null)}>Fit</button>
      </div>
      <div className="sheet-scale" aria-hidden="true">
        <span className="bar" style={{ width: bar * ppi }} />
        <span>{bar}" · grid 12"{fine ? ' and 1"' : ''}</span>
      </div>
    </div>
  );
}
