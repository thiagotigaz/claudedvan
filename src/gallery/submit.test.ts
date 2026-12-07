import { describe, expect, it } from 'vitest';
import { CATALOG } from '../engine/catalog';
import { decodeShare } from '../engine/share';
import { FINISH_GROUPS } from '../engine/types';
import { MATERIALS } from '../finishes';
import { RECIPES } from '../recipes';
import { vanById } from '../vans';
import { MAX_URL, NEW_ISSUE, PASTE_LINK, SITE, galleryIssue, shareLink } from './submit';

/** The title and body GitHub reads back out of the URL. */
const read = (url: string) => {
  const u = new URL(url);
  return { base: u.origin + u.pathname, title: u.searchParams.get('title') ?? '', body: u.searchParams.get('body') ?? '' };
};

describe('submit to the gallery', () => {
  for (const r of RECIPES) {
    it(`${r.name}: the issue URL is under ${MAX_URL} characters and carries its share link`, () => {
      const issue = galleryIssue(r, vanById(r.van).name);
      expect(issue.url.length).toBeLessThan(MAX_URL);
      expect(issue.linkInBody).toBe(true);
      expect(issue.link).toBe(shareLink(r));
      expect(issue.link.startsWith(`${SITE}#share/`)).toBe(true);
      const { base, title, body } = read(issue.url);
      expect(base).toBe(NEW_ISSUE);
      expect(title).toBe(`Gallery: ${r.name}`);
      expect(body).toContain(`Share link: ${issue.link}`);
      expect(body).toContain(`Van: ${vanById(r.van).name}`);
      // the link in the body opens the same build
      const hash = new URL(issue.link).hash;
      const back = decodeShare(hash);
      expect(back.ok && back.recipe.modules).toEqual(r.modules);
    });
  }

  it('every sample stays under the URL limit, with 7 group finishes and 10 swaps added', () => {
    const groups = new Map<string, string[]>();
    for (const c of CATALOG) if (c.group !== '') groups.set(c.group, [...(groups.get(c.group) ?? []), c.id]);
    const swaps: Record<string, string> = {};
    for (const ids of groups.values()) {
      if (ids.length >= 2 && Object.keys(swaps).length < 10) swaps[ids[0]] = ids[1];
    }
    expect(Object.keys(swaps)).toHaveLength(10);
    for (const r of RECIPES) {
      const finishes = Object.fromEntries(
        FINISH_GROUPS.map((g) => {
          if (g.id === 'exterior') return [g.id, `factory/${vanById(r.van).paints?.[0]?.code ?? 'YZ'}`];
          const m = (['paint', 'stain', 'clear', 'natural'] as const).find((id) => MATERIALS[id].fits.includes(g.id))!;
          return [g.id, m === 'paint' ? 'paint/#2f4f4f' : m === 'stain' ? 'stain/walnut' : m];
        }),
      );
      expect(Object.keys(finishes)).toHaveLength(7);
      const full = { ...structuredClone(r), swaps, finishes };
      const issue = galleryIssue(full, vanById(r.van).name);
      expect(issue.url.length).toBeLessThan(MAX_URL);
      expect(issue.linkInBody).toBe(true);
      const back = decodeShare(new URL(issue.link).hash);
      expect(back.ok && back.recipe.swaps).toEqual(swaps);
      expect(back.ok && back.recipe.finishes).toEqual(finishes);
    }
  });

  it('the body has the credit line and the two checkboxes', () => {
    const { body } = read(galleryIssue(RECIPES[0], 'Ford Transit').url);
    expect(body).toContain('Credit (optional, a first name or handle; never an email):');
    expect(body).toContain("- [ ] I'm happy for this build to be in the public repo under Apache-2.0");
    expect(body).toContain("- [ ] There's nothing private in the build name");
  });

  it('title and body round-trip through URL, whatever the name holds', () => {
    const name = 'Ünïcode & "quotes" + #hash ?q=1 / 100% van 🚐\nnew line';
    const r = { ...structuredClone(RECIPES[0]), name };
    const issue = galleryIssue(r, 'Van & co.');
    const { title, body } = read(issue.url);
    expect(title).toBe(`Gallery: ${name}`);
    expect(body).toContain(`Share link: ${issue.link}`);
    expect(body).toContain('Van: Van & co.');
    // nothing in the query that a browser or GitHub would cut or read as the end of it
    expect(new URL(issue.url).search).not.toMatch(/[\s"#<>]/);
    expect(issue.url.split('&')).toHaveLength(2);
  });

  it('a link too long for the URL is left out: the body asks for it instead', () => {
    // a long name makes a long link (the name is in it); the title is cut at 100 characters
    const r = { ...structuredClone(RECIPES[0]), name: 'x'.repeat(9_000) };
    const issue = galleryIssue(r, 'Ford Transit');
    expect(issue.linkInBody).toBe(false);
    expect(issue.url.length).toBeLessThan(MAX_URL);
    const { title, body } = read(issue.url);
    expect(title.length).toBeLessThanOrEqual('Gallery: '.length + 100);
    expect(title.endsWith('…')).toBe(true);
    expect(body).toContain(`Share link: ${PASTE_LINK}`);
    expect(body).not.toContain('#share/');
    expect(issue.link).toBe(shareLink(r));
  });
});
