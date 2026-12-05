/**
 * Google Analytics 4, and nothing else. Only claudedvan.com sends; dev.claudedvan.com sends with
 * ?ga_debug=1 (to GA4 DebugView); localhost, `npm run dev` and the tests send nothing. gtag.js
 * loads from Google after the page is ready, and if it is blocked the site works the same.
 *
 * A share link carries the whole build in the URL hash, so every page view and event goes out with
 * a page_location cut down to the page and the step (see `cleanUrl`). Values are ids, counts and
 * short strings, never free text or build JSON.
 */

const ID = 'G-HJXCJ7GF1F';
const PAGES = ['build', 'setup', 'explore', 'drawings', 'cutlist', 'budget', 'tools', 'sources', 'parts'];

type Param = string | number | boolean | undefined;
type Params = Record<string, Param>;
type Gtag = (...args: unknown[]) => void;

let mode: 'off' | 'on' | 'debug' = 'off';
let gtag: Gtag | null = null;
let page = '';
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

/** gtag.js loads at the latest this long after the load event, whether or not the page said it is ready. */
const READY_CAP_MS = 8000;
let loaded = false;
let ready = false;
let started = false;
let capTimer: ReturnType<typeof setTimeout> | undefined;

function inject() {
  if (started) return;
  started = true;
  clearTimeout(capTimer);
  gtag?.('set', 'user_properties', { webgl: hasWebgl() });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
  document.head.appendChild(s);
}

/** Load gtag.js when the page is ready, the load event has fired, and the browser is idle. */
function schedule() {
  if (!loaded || !ready || started) return;
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(inject, { timeout: 2000 });
  else setTimeout(inject, 0);
}

/**
 * The page has what the visitor came for: the first 3D frame on Build, or (when the 3D fails) the
 * error screen, or the page itself on every other page. gtag.js waits for this, so it never competes
 * with the 3D for the phone's network and main thread. Harmless to call early, twice, or when sending is off.
 */
export function pageReady() {
  ready = true;
  schedule();
}

/** Turn sending on where it belongs, and load gtag.js once the page is ready. */
export function initAnalytics() {
  if (typeof window === 'undefined' || gtag) return;
  mode = sendMode(window.location.hostname, window.location.search, import.meta.env.PROD);
  if (mode === 'off') return;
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
  window.addEventListener('webglcontextlost', () => trackError('webgl', 'context lost'), true);
  document.addEventListener('click', onLinkClick, true);
  document.addEventListener('auxclick', onLinkClick, true);

  const onLoad = () => {
    loaded = true;
    capTimer = setTimeout(inject, READY_CAP_MS);
    schedule();
  };
  if (document.readyState === 'complete') onLoad();
  else window.addEventListener('load', onLoad, { once: true });
}
