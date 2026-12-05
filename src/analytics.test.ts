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
    a.pageReady();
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
    a.pageReady();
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
    a.pageReady();
    vi.runAllTimers();
    const calls = on.win.dataLayer!.map((x) => [...x]);
    expect(calls).toContainEqual(['set', 'user_properties', { builds: '3-5' }]);
  });
});

describe('when gtag.js loads', () => {
  const GTAG = 'https://www.googletagmanager.com/gtag/js?id=G-HJXCJ7GF1F';

  /** The live site, with a requestIdleCallback that holds on to the callback until the test runs it. */
  async function liveWithIdle() {
    vi.useFakeTimers();
    vi.stubEnv('PROD', true);
    const b = fakeBrowser('https://claudedvan.com/#build');
    const idle = vi.fn<(cb: () => void, opts?: { timeout: number }) => number>(() => 1);
    (b.win as unknown as { requestIdleCallback: typeof idle }).requestIdleCallback = idle;
    const a = await load();
    a.initAnalytics();
    return { ...b, idle, a };
  }

  it('waits for the page to be ready, then for an idle moment', async () => {
    const { scripts, idle, a } = await liveWithIdle();
    vi.advanceTimersByTime(5000);
    expect(idle).not.toHaveBeenCalled();
    expect(scripts).toEqual([]);
    a.pageReady();
    expect(scripts).toEqual([]);
    expect(idle).toHaveBeenCalledTimes(1);
    expect(idle.mock.calls[0][1]).toEqual({ timeout: 2000 });
    idle.mock.calls[0][0]();
    expect(scripts).toEqual([GTAG]);
  });

  it('loads at 8 s after load when the page never says it is ready', async () => {
    const { scripts, idle } = await liveWithIdle();
    vi.advanceTimersByTime(7900);
    expect(scripts).toEqual([]);
    vi.advanceTimersByTime(100);
    expect(scripts).toEqual([GTAG]);
    expect(idle).not.toHaveBeenCalled();
  });

  it('loads once, however many signals come', async () => {
    const { scripts, idle, a } = await liveWithIdle();
    a.pageReady();
    a.pageReady();
    expect(idle).toHaveBeenCalledTimes(1);
    idle.mock.calls[0][0]();
    idle.mock.calls[0][0]();
    vi.runAllTimers();
    expect(scripts).toEqual([GTAG]);
  });

  it('loads once when ready comes first and the 8 s timer after', async () => {
    const { scripts, idle, a } = await liveWithIdle();
    a.pageReady();
    idle.mock.calls[0][0]();
    vi.advanceTimersByTime(9000);
    expect(scripts).toEqual([GTAG]);
  });

  it('uses a timeout of 0 where there is no requestIdleCallback', async () => {
    vi.useFakeTimers();
    vi.stubEnv('PROD', true);
    const { scripts } = fakeBrowser('https://claudedvan.com/#setup');
    const a = await load();
    a.initAnalytics();
    a.pageReady();
    expect(scripts).toEqual([]);
    vi.advanceTimersByTime(0);
    expect(scripts).toEqual([GTAG]);
  });

  it('keeps events from before the load in the queue, and still sets webgl', async () => {
    const { win, scripts, idle, a } = await liveWithIdle();
    a.track('van_selected', { van_id: 'transit-148-hr' });
    a.pageReady();
    idle.mock.calls[0][0]();
    const calls = win.dataLayer!.map((x) => [...x]);
    expect(calls.filter((c) => c[0] === 'event')).toHaveLength(1);
    expect(calls).toContainEqual(['set', 'user_properties', { webgl: 'no' }]);
    expect(scripts).toEqual([GTAG]);
  });

  it('does nothing when sending is off', async () => {
    vi.useFakeTimers();
    const { win, scripts } = fakeBrowser('https://claudedvan.com/#setup');
    const a = await load();
    a.initAnalytics();
    a.pageReady();
    vi.runAllTimers();
    expect(win.dataLayer).toBeUndefined();
    expect(scripts).toEqual([]);
  });
});
