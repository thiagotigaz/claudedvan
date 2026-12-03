import { describe, expect, it } from 'vitest';
import { decodeShare } from '../engine/share';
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
