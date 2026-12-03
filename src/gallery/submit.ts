/**
 * "Submit to the gallery" (spec §7, story B11): a new GitHub issue in the repo, filled in with the
 * build's share link, its van, a line for credit and the two consent boxes. The owner reads it,
 * decodes the link into `src/gallery/<id>.ts` and opens a PR. Pure functions: no React, no DOM.
 */
import { shareHash } from '../engine/share';
import type { Recipe } from '../engine/types';

/** Share links in an issue always point at the live site, whatever page the submitter is on. */
export const SITE = 'https://claudedvan.com/';
export const NEW_ISSUE = 'https://github.com/thiagotigaz/claudedvan/issues/new';
/** Past this, browsers and GitHub start to cut or refuse the URL. */
export const MAX_URL = 8_000;
/** The body's link line when the link would make the URL too long; the app copies the link instead. */
export const PASTE_LINK = 'Paste your share link here';
/** A long build name is cut in the title; the share link carries all of it. */
const TITLE_MAX = 100;

/** The share link to the live site: `https://claudedvan.com/#share/…`. */
export function shareLink(recipe: Recipe): string {
  return SITE + shareHash(recipe);
}

export function issueTitle(recipe: Recipe): string {
  const name = recipe.name.trim() || 'Untitled build';
  return `Gallery: ${name.length > TITLE_MAX ? `${name.slice(0, TITLE_MAX - 1).trimEnd()}…` : name}`;
}

export function issueBody(link: string, vanName: string): string {
  return [
    'Please add this build to the Explore gallery.',
    '',
    `Share link: ${link}`,
    `Van: ${vanName}`,
    'Credit (optional, a first name or handle; never an email): ',
    '',
    "- [ ] I'm happy for this build to be in the public repo under Apache-2.0",
    "- [ ] There's nothing private in the build name",
    '',
  ].join('\n');
}

const issueUrl = (title: string, body: string) => `${NEW_ISSUE}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;

export interface GalleryIssue {
  /** the new-issue URL to open */
  url: string;
  /** the build's share link */
  link: string;
  /** false when the link didn't fit: the body asks for it, and the app copies it to the clipboard */
  linkInBody: boolean;
}

/** The prefilled new-issue URL for this build, always under `MAX_URL` characters: the title is cut at 100 characters, and a link that doesn't fit is left out. */
export function galleryIssue(recipe: Recipe, vanName: string): GalleryIssue {
  const link = shareLink(recipe);
  const title = issueTitle(recipe);
  const url = issueUrl(title, issueBody(link, vanName));
  if (url.length < MAX_URL) return { url, link, linkInBody: true };
  return { url: issueUrl(title, issueBody(PASTE_LINK, vanName)), link, linkInBody: false };
}
