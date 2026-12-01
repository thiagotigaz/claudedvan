import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';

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

/**
 * A drawing surface in real inches. Wheel or pinch to zoom, drag to pan, double-click to fit.
 * Strokes keep a constant screen width; text is sized in inches so it grows as you zoom in.
 */
export function Sheet({ bounds, children }: { bounds: Box; children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1200, h: 800 });
  const [view, setView] = useState<Box | null>(null);

  useLayoutEffect(() => {
    const el = wrap.current!;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setSize({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = useMemo(() => fitTo(bounds, size), [bounds.x, bounds.y, bounds.w, bounds.h, size.w, size.h]);
  const fitRef = useRef(fit);
  fitRef.current = fit;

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

  const drag = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const dx = (e.clientX - drag.current.x) / ppi;
    const dy = (e.clientY - drag.current.y) / ppi;
    drag.current = { x: e.clientX, y: e.clientY };
    setView((prev) => {
      const cur = prev ?? fitRef.current;
      return { ...cur, x: cur.x - dx, y: cur.y - dy };
    });
  };
  const onPointerUp = () => {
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
