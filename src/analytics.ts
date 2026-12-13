/**
 * Google Analytics 4, and nothing else. Only claudedvan.com sends; dev.claudedvan.com sends with
 * ?ga_debug=1 (to GA4 DebugView); localhost, `npm run dev` and the tests send nothing. gtag.js
 * loads from Google once the page is ready, and if it is blocked the site works the same.
 *
 * A share link carries the whole build in the URL hash, so every page view and event goes out with
 * a page_location cut down to the page and the step (see `cleanUrl`). Values are ids, counts and
 * short strings, never free text or build JSON. The two timing events (`page_timing`, `orbit_fps`)
 * carry only whole numbers and `net`, a connection type checked against a short pattern.
 */

const ID = 'G-HJXCJ7GF1F';
const PAGES = ['build', 'setup', 'drawings', 'cutlist', 'budget', 'tools', 'sources', 'parts', 'wiring', 'about', 'compare'];

type Param = string | number | boolean | undefined;
type Params = Record<string, Param>;
type Gtag = (...args: unknown[]) => void;

let mode: 'off' | 'on' | 'debug' = 'off';
let gtag: Gtag | null = null;
let page = '';
let ready = false;
let loaded = false;
let started = false;
let kick: (() => void) | null = null;
const sent = new Set<string>();

/** Whether this page sends: only the live site, or the dev site when asked. */
export function sendMode(hostname: string, search: string, prod: boolean): 'off' | 'on' | 'debug' {
  if (!prod) return 'off';
  if (hostname === 'claudedvan.com' || hostname === 'www.claudedvan.com') return 'on';
  if (hostname === 'dev.claudedvan.com' && new URLSearchParams(search).get('ga_debug') === '1') return 'debug';
  return 'off';
}

/** The page and step a hash points at: `#build/layout/aisle/x/2` is build, layout. Anything else is no page. */
export function routeOf(hash: string): { page: string; step?: string } {
  const [id, step] = hash.replace(/^#/, '').split('/');
  if (id === 'share') return { page: 'setup' };
  if (id === '3d') return { page: 'build' };
  // an old Explore link opens Setup's cards
  if (id === 'explore') return { page: 'setup' };
  if (!PAGES.includes(id)) return { page: '' };
  return id === 'build' && step && /^[a-z0-9-]{1,60}$/.test(step) ? { page: id, step } : { page: id };
}

/** The URL without the query, the share hash, the view or the selection: origin, path, page, step. */
export function cleanUrl(href: string): string {
  const u = new URL(href);
  const r = routeOf(u.hash);
  return `${u.origin}${u.pathname}${r.page ? `#${r.page}${r.step ? `/${r.step}` : ''}` : ''}`;
}

/** Keep a value inside GA4's limits: 100 characters, and no links in error text. */
const clip = (v: Param) => (typeof v === 'string' ? v.replace(/\b[a-z][a-z0-9+.-]*:\/\/\S+/gi, '[url]').slice(0, 100) : v);

/** Send one event. A no-op unless `initAnalytics` turned sending on. */
export function track(event: string, params: Params = {}) {
  if (mode === 'off' || !gtag || !/^[a-z][a-z0-9_]{0,39}$/.test(event)) return;
  const out: Params = {};
  for (const [k, v] of Object.entries(params).slice(0, 23)) if (v !== undefined) out[k] = clip(v);
  const page_location = cleanUrl(window.location.href);
  gtag('set', { page_location });
  gtag('event', event, { ...out, page_location, ...(mode === 'debug' ? { debug_mode: true } : {}) });
}

/** The params of `wiring_viewed`: the section (`12v`, `charging` or `120v`) and where it came from (a tap on the `diagram` or the `list`). */
export function wiringViewedParams(section: '12v' | 'charging' | '120v', from: 'diagram' | 'list'): { section: string; from: string } {
  return { section, from };
}

/** The params of `setup_view_changed`: the map view only (`above` or `rear`). */
export function viewChangedParams(view: 'above' | 'rear'): { view: string } {
  return { view };
}

/** The params of `setup_open_toggled`: the state the Closed / Open switch went to, and nothing else. */
export function setupOpenToggledParams(state: 'open' | 'closed'): { state: string } {
  return { state };
}

/** The params of `purchase_recorded`: what kind of purchase and whether it is part of a line. No money, names or notes. */
export function purchaseRecordedParams(kind: 'plan' | 'other' | 'extra', partial: boolean): { kind: string; partial: 'yes' | 'no' } {
  return { kind, partial: partial ? 'yes' : 'no' };
}

/** The params of `purchases_file`: which action, and for an import whether the file was accepted. No file contents, names or money. */
export function purchasesFileParams(action: 'export' | 'list' | 'import', valid?: boolean): { action: string; valid?: 'yes' | 'no' } {
  return valid === undefined ? { action } : { action, valid: valid ? 'yes' : 'no' };
}

/** The params of `compare_changed`: which change, the column letter, the kind of build and the switch. No build names, ids or recipes. */
export function compareChangedParams(
  what: 'build' | 'added' | 'removed' | 'differences' | 'van',
  more: { build?: 'A' | 'B' | 'C'; kind?: string; on?: boolean; van?: string } = {},
): { what: string; build?: string; kind?: string; on?: 'yes' | 'no'; van_id?: string } {
  return {
    what,
    ...(more.build ? { build: more.build } : {}),
    ...(more.kind ? { kind: more.kind } : {}),
    ...(more.van ? { van_id: more.van } : {}),
    ...(more.on === undefined ? {} : { on: more.on ? 'yes' : 'no' as const }),
  };
}

/** Send an event only the first time this key comes up in the visit, like the first drag on a step. */
export function trackOnce(key: string, event: string, params?: Params) {
  if (sent.has(key)) return;
  sent.add(key);
  track(event, params);
}

/** A page view: the app is one page, so it sends these itself when the hash route changes. */
export function trackPage(id: string, title: string) {
  page = id;
  track('page_view', { page_title: title, page: id });
}

/** Store and outbound links, from one listener: a buy button carries data-item. */
function onLinkClick(e: MouseEvent) {
  if (e.type === 'auxclick' && e.button !== 1) return;
  const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
  if (!(a instanceof HTMLAnchorElement) || a.host === window.location.host || !/^https?:$/.test(a.protocol)) return;
  const domain = a.hostname.replace(/^www\./, '');
  const r = routeOf(window.location.hash);
  const where = page || r.page;
  if (a.dataset.item) track('buy_link_clicked', { item_id: a.dataset.item, store: domain, page: where, step_id: where === 'build' ? r.step : undefined, transport_type: 'beacon' });
  else track('outbound_clicked', { domain, page: where });
}

/** How many builds this browser keeps, in the buckets of the `builds` user property. */
export function buildsBucket(n: number): '1' | '2' | '3-5' | '6+' {
  return n <= 1 ? '1' : n === 2 ? '2' : n <= 5 ? '3-5' : '6+';
}

/** The `viewport` user property: `phone` under 700 px, `tablet` from 700 to 1100 px (1100 included), `desktop` above. */
export function viewportClass(width: number): 'phone' | 'tablet' | 'desktop' {
  return width < 700 ? 'phone' : width <= 1100 ? 'tablet' : 'desktop';
}

/** The `builds` user property: set on load and whenever the count changes. A no-op unless sending is on. */
export function setBuildsCount(n: number) {
  if (mode === 'off' || !gtag) return;
  gtag('set', 'user_properties', { builds: buildsBucket(n) });
}

const errors = { n: 0 };
/** An error worth knowing about: a crash, a failed promise, a page that broke, or the 3D view losing WebGL. */
export function trackError(kind: string, message: string) {
  // a broken loop can throw every frame; a handful per visit says enough
  if (++errors.n > 10) return;
  track('app_error', { kind, message });
}

function hasWebgl() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') ?? c.getContext('webgl');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return gl ? 'yes' : 'no';
  } catch {
    return 'no';
  }
}

const marks: Partial<Record<'content' | 'first_3d', number>> = {};
let lcp: number | undefined;

/** Note, once, when the step text or the first 3D frame showed (ms since the page started). A no-op unless sending is on. */
export function markTiming(name: 'content' | 'first_3d') {
  if (mode === 'off' || marks[name] !== undefined) return;
  try {
    marks[name] = Math.round(performance.now());
  } catch {
    /* no clock, no mark */
  }
}

export interface TimingInput {
  page: string;
  fcp?: number;
  lcp?: number;
  content?: number;
  first3d?: number;
  /** bytes of script fetched from this site; 0 means all cached */
  jsBytes?: number;
  net?: string;
}

const whole = (v: number | undefined) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : undefined);

/** The params of `page_timing`: whole numbers and `net`. A value that is missing or not finite is left out. */
export function timingParams(i: TimingInput): Params {
  const build = i.page === 'build';
  const jsBytes = whole(i.jsBytes);
  return {
    page: i.page,
    fcp_ms: whole(i.fcp),
    lcp_ms: whole(i.lcp),
    content_ms: build ? whole(i.content) : undefined,
    first_3d_ms: build ? whole(i.first3d) : undefined,
    js_kb: jsBytes === undefined ? undefined : Math.round(jsBytes / 1024),
    net: typeof i.net === 'string' && /^[a-z0-9-]{1,10}$/.test(i.net) ? i.net : 'unknown',
  };
}

/** The params of `orbit_fps`, or null when there is no time to divide by. */
export function orbitParams(frames: number, ms: number, draws: number, stepIndex: number): Params | null {
  if (!(ms > 0)) return null;
  return { fps: Math.round((frames * 1000) / ms), draws: Math.round(draws), step_index: Math.round(stepIndex) };
}

/** The params of `part_slid`: what kind of part moved, where it is going, and how it was asked. Nothing else. */
export function slidParams(kind: 'slab' | 'drawer', state: 'open' | 'closed', via: 'tap' | 'all'): Params {
  return { mover_kind: kind, state, via };
}

/** Send `orbit_fps` once per visit: how fast the 3D drew over the first 2 s of turning it. */
export function trackOrbitFps(frames: number, ms: number, draws: number, stepIndex: number) {
  if (mode === 'off') return;
  const p = orbitParams(frames, ms, draws, stepIndex);
  if (p) trackOnce('orbit_fps', 'orbit_fps', p);
}

let orbitWin: { t0: number; frames: number } | null = null;

/** The 3D view starts turning: open the window of frames that `orbit_fps` counts. */
export function orbitStart() {
  if (mode !== 'off') orbitWin ??= { t0: performance.now(), frames: 0 };
}

/** The turning stopped. frameloop="demand" draws only while something moves, so a short drag would read as a low fps. */
export function orbitEnd() {
  orbitWin = null;
}

/** A frame was drawn (`draws` = draw calls in it): after 2 s of turning, send `orbit_fps` (once per visit). */
export function orbitFrame(draws: number, stepIndex: number) {
  if (!orbitWin) return;
  orbitWin.frames++;
  const ms = performance.now() - orbitWin.t0;
  if (ms < 2000) return;
  const frames = orbitWin.frames;
  orbitWin = null;
  trackOrbitFps(frames, ms, draws, stepIndex);
}

/** Read what the browser measured and send `page_timing`. Never throws. */
function sendTiming() {
  try {
    const r = routeOf(window.location.hash).page;
    const page = r || (marks.content !== undefined ? 'build' : 'setup');
    let fcp: number | undefined;
    if (typeof performance?.getEntriesByName === 'function') fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime;
    let jsBytes: number | undefined;
    const origin = window.location.origin;
    if (origin && typeof performance?.getEntriesByType === 'function') {
      jsBytes = 0;
      for (const e of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) {
        if (e.initiatorType === 'script' && e.name.startsWith(origin)) jsBytes += e.transferSize || 0;
      }
    }
    const conn = (typeof navigator !== 'undefined' ? (navigator as unknown as { connection?: { effectiveType?: string } }).connection : undefined)?.effectiveType;
    track('page_timing', timingParams({ page, fcp, lcp, content: marks.content, first3d: marks.first_3d, jsBytes, net: conn }));
  } catch {
    /* analytics must never break the page */
  }
}

/** The page is ready (Build drew its first 3D frame, or the 3D failed, or this is not the Build page): gtag.js may load. */
export function pageReady() {
  ready = true;
  kick?.();
}

/** Turn sending on where it belongs, and load gtag.js once the page is ready. */
export function initAnalytics() {
  if (typeof window === 'undefined' || gtag) return;
  mode = sendMode(window.location.hostname, window.location.search, import.meta.env.PROD);
  if (mode === 'off') return;
  try {
    if (typeof PerformanceObserver === 'function') {
      // the last entry is the largest paint so far
      new PerformanceObserver((list) => {
        const last = list.getEntries().at(-1);
        if (last) lcp = last.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    }
  } catch {
    /* an older browser: no lcp_ms */
  }
  const w = window as unknown as { dataLayer: unknown[] };
  w.dataLayer = w.dataLayer || [];
  // gtag.js reads the queue as `arguments` objects, not arrays
  gtag = function () {
    w.dataLayer.push(arguments);
  };
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  gtag('js', new Date());
  gtag('set', { send_page_view: false, page_location: cleanUrl(window.location.href) });
  gtag('config', ID, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: cleanUrl(window.location.href),
    ...(mode === 'debug' ? { debug_mode: true } : {}),
  });
  const width = window.innerWidth;
  gtag('set', 'user_properties', { viewport: viewportClass(width) });

  window.addEventListener('error', (e) => trackError('error', e.message || 'unknown'));
  window.addEventListener('unhandledrejection', (e) => trackError('promise', e.reason instanceof Error ? e.reason.message : String(e.reason)));
  // the event does not bubble, but a capturing listener on the window still sees it
  window.addEventListener(
    'webglcontextlost',
    () => {
      trackError('webgl', 'context lost');
      pageReady();
    },
    true,
  );
  document.addEventListener('click', onLinkClick, true);
  document.addEventListener('auxclick', onLinkClick, true);

  // gtag.js loads once the window has loaded and the page says it is ready (and the browser is idle),
  // or 8 s after the load at the latest
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  let capTimer: ReturnType<typeof setTimeout> | undefined;
  let scheduled = false;
  const start = () => {
    if (started) return;
    started = true;
    clearTimeout(idleTimer);
    clearTimeout(capTimer);
    gtag?.('set', 'user_properties', { webgl: hasWebgl() });
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
    document.head.appendChild(s);
    sendTiming();
  };
  kick = () => {
    if (started || scheduled || !loaded || !ready) return;
    scheduled = true;
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(start, { timeout: 2000 });
    else idleTimer = setTimeout(start, 0);
  };
  const onLoad = () => {
    loaded = true;
    capTimer = setTimeout(start, 8000);
    kick?.();
  };
  if (document.readyState === 'complete') onLoad();
  else window.addEventListener('load', onLoad, { once: true });
}
