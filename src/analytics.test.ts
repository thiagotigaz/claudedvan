import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildsBucket, cleanUrl, routeOf, sendMode, viewportClass } from './analytics';

// analytics.ts keeps its state once turned on, so each test loads a fresh copy
const load = async () => {
  vi.resetModules();
  return import('./analytics');
};

/** Just enough of a browser for initAnalytics, at the given address. */
function fakeBrowser(href: string) {
  const u = new URL(href);
  const scripts: string[] = [];
  const win = {
    location: { href, hostname: u.hostname, host: u.host, search: u.search, hash: u.hash },
    innerWidth: 390,
    addEventListener: vi.fn(),
  } as unknown as Window & { dataLayer?: IArguments[] };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', {
    readyState: 'complete',
    addEventListener: vi.fn(),
    createElement: () => ({}),
    head: { appendChild: (s: { src: string }) => scripts.push(s.src) },
  });
  return { win, scripts };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('cleanUrl', () => {
  it('drops a share hash, which carries the whole build', () => {
    expect(cleanUrl('https://claudedvan.com/#share/eyJ2IjoxLCJuYW1lIjoiTXkgdmFuIn0')).toBe('https://claudedvan.com/#setup');
  });
  it('keeps the page and the step of a build hash, not the view, the selection or the instruction', () => {
    expect(cleanUrl('https://claudedvan.com/#build/rough-wire/aisle/run-dc-12%2Fmain/3')).toBe('https://claudedvan.com/#build/rough-wire');
    expect(cleanUrl('https://claudedvan.com/#build')).toBe('https://claudedvan.com/#build');
  });
  it('drops a hash it does not know, and a step that is not an id', () => {
    expect(cleanUrl('https://claudedvan.com/#my-van-notes')).toBe('https://claudedvan.com/');
    expect(cleanUrl('https://claudedvan.com/#build/{"van":"x"}')).toBe('https://claudedvan.com/#build');
  });
  it('drops the query string', () => {
    expect(cleanUrl('https://dev.claudedvan.com/?ga_debug=1&name=Our%20van#tools')).toBe('https://dev.claudedvan.com/#tools');
    expect(cleanUrl('https://claudedvan.com/?utm_source=hn')).toBe('https://claudedvan.com/');
  });
  it('keeps the Explore page, and nothing after it', () => {
    expect(cleanUrl('https://claudedvan.com/#explore')).toBe('https://claudedvan.com/#explore');
    expect(cleanUrl('https://claudedvan.com/#explore/some-build')).toBe('https://claudedvan.com/#explore');
  });
  it('reads the old 3d page as build', () => {
    expect(routeOf('#3d')).toEqual({ page: 'build' });
  });
});

describe('sendMode', () => {
  it('sends only from the live site, or the dev site when asked', () => {
    expect(sendMode('claudedvan.com', '', true)).toBe('on');
    expect(sendMode('dev.claudedvan.com', '', true)).toBe('off');
    expect(sendMode('dev.claudedvan.com', '?ga_debug=1', true)).toBe('debug');
    expect(sendMode('localhost', '?ga_debug=1', true)).toBe('off');
    expect(sendMode('claudedvan.com', '', false)).toBe('off');
  });
});

describe('track', () => {
  it('is a no-op in the tests, even at the live address', async () => {
    const { win, scripts } = fakeBrowser('https://claudedvan.com/#build/layout');
    const a = await load();
    a.initAnalytics();
    a.track('van_selected', { van_id: 'transit-148-hr' });
    expect(win.dataLayer).toBeUndefined();
    expect(scripts).toEqual([]);
  });

  it('is a no-op on localhost', async () => {
    vi.stubEnv('PROD', true);
    const { win, scripts } = fakeBrowser('http://localhost:5173/?ga_debug=1#setup');
    const a = await load();
    a.initAnalytics();
    a.track('van_selected', { van_id: 'transit-148-hr' });
    expect(win.dataLayer).toBeUndefined();
    expect(scripts).toEqual([]);
  });

  it('on the live site, sends events with a clean page_location and loads gtag.js', async () => {
    vi.useFakeTimers();
    vi.stubEnv('PROD', true);
    const { win, scripts } = fakeBrowser('https://claudedvan.com/?ref=hn#share/eyJ2IjoxfQ');
    const a = await load();
    a.initAnalytics();
    a.track('shared_build_opened', { valid: 'yes', note: 'x'.repeat(300) });
    a.track('Bad Name');
    vi.runAllTimers();
    const calls = win.dataLayer!.map((x) => [...x]);
    expect(calls[0]).toEqual(['consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' }]);
    expect(calls.find((c) => c[0] === 'config')?.[2]).toMatchObject({ send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
    const events = calls.filter((c) => c[0] === 'event');
    expect(events).toHaveLength(1);
    expect(events[0][2]).toMatchObject({ valid: 'yes', page_location: 'https://claudedvan.com/#setup' });
    expect((events[0][2] as { note: string }).note).toHaveLength(100);
    expect(JSON.stringify(calls)).not.toContain('eyJ2');
    expect(scripts).toEqual(['https://www.googletagmanager.com/gtag/js?id=G-HJXCJ7GF1F']);
  });
});

describe('when gtag.js loads', () => {
  const GTAG = 'https://www.googletagmanager.com/gtag/js?id=G-HJXCJ7GF1F';
  const setup = async () => {
    vi.useFakeTimers();
    vi.stubEnv('PROD', true);
    const b = fakeBrowser('https://claudedvan.com/#build');
    const a = await load();
    a.initAnalytics();
    return { ...b, a };
  };

  it('waits for the page to be ready, then for the browser to be idle', async () => {
    const { win, scripts, a } = await setup();
    let idle: (() => void) | undefined;
    const ric = vi.fn((cb: () => void) => {
      idle = cb;
      return 1;
    });
    (win as unknown as { requestIdleCallback: unknown }).requestIdleCallback = ric;
    vi.advanceTimersByTime(7000);
    expect(scripts).toEqual([]);
    expect(ric).not.toHaveBeenCalled();
    a.pageReady();
    expect(ric).toHaveBeenCalledWith(expect.any(Function), { timeout: 2000 });
    expect(scripts).toEqual([]);
    idle!();
    expect(scripts).toEqual([GTAG]);
  });

  it('loads on the next tick when the browser has no requestIdleCallback', async () => {
    const { scripts, a } = await setup();
    a.pageReady();
    expect(scripts).toEqual([]);
    vi.advanceTimersByTime(0);
    expect(scripts).toEqual([GTAG]);
  });

  it('loads 8 s after the load at the latest, and sets the webgl property', async () => {
    const { win, scripts } = await setup();
    vi.advanceTimersByTime(7999);
    expect(scripts).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(scripts).toEqual([GTAG]);
    const calls = win.dataLayer!.map((x) => [...x]);
    expect(calls).toContainEqual(['set', 'user_properties', { webgl: 'no' }]);
  });

  it('loads once, however often the page says it is ready', async () => {
    const { scripts, a } = await setup();
    a.pageReady();
    a.pageReady();
    vi.advanceTimersByTime(8000);
    vi.runAllTimers();
    a.pageReady();
    vi.runAllTimers();
    expect(scripts).toHaveLength(1);
  });

  it('keeps the events sent before the load in the data layer', async () => {
    const { win, scripts, a } = await setup();
    a.track('van_selected', { van_id: 'transit-148-hr' });
    expect(scripts).toEqual([]);
    const events = win.dataLayer!.map((x) => [...x]).filter((c) => c[0] === 'event');
    expect(events).toHaveLength(1);
    expect(events[0][1]).toBe('van_selected');
  });
});

describe('the viewport user property', () => {
  it('is phone under 700 px, tablet from 700 to 1100 px, and desktop above', () => {
    expect([390, 699, 700, 1100, 1101, 1400].map(viewportClass)).toEqual(['phone', 'phone', 'tablet', 'tablet', 'desktop', 'desktop']);
  });

  it('is set on the live site from the window width', async () => {
    vi.useFakeTimers();
    vi.stubEnv('PROD', true);
    const on = fakeBrowser('https://claudedvan.com/#setup');
    const a = await load();
    a.initAnalytics();
    vi.runAllTimers();
    const calls = on.win.dataLayer!.map((x) => [...x]);
    expect(calls).toContainEqual(['set', 'user_properties', { viewport: 'phone' }]);
  });
});

describe('the builds user property', () => {
  it('buckets the count as 1, 2, 3-5 and 6+', () => {
    expect([1, 2, 3, 5, 6, 50].map(buildsBucket)).toEqual(['1', '2', '3-5', '3-5', '6+', '6+']);
  });

  it('is set on the live site, and not in the tests', async () => {
    vi.useFakeTimers();
    const off = fakeBrowser('https://claudedvan.com/#setup');
    let a = await load();
    a.initAnalytics();
    a.setBuildsCount(3);
    expect(off.win.dataLayer).toBeUndefined();

    vi.stubEnv('PROD', true);
    const on = fakeBrowser('https://claudedvan.com/#setup');
    a = await load();
    a.initAnalytics();
    a.setBuildsCount(3);
    vi.runAllTimers();
    const calls = on.win.dataLayer!.map((x) => [...x]);
    expect(calls).toContainEqual(['set', 'user_properties', { builds: '3-5' }]);
  });
});
