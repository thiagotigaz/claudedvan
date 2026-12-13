/**
 * Which page an address opens, without React or a DOM, so it can be tested in plain node.
 * `#explore` is no page any more: it opens Setup's "Start from a sample" fold (see `App.tsx`).
 */

export const PAGE_IDS = ['build', 'setup', 'drawings', 'wiring', 'cutlist', 'budget', 'tools', 'sources', 'parts', 'about'] as const;
export type PageId = (typeof PAGE_IDS)[number];

const firstSegment = (hash: string): string => hash.replace('#', '').split('/')[0];

/** An old `#explore` link (or `#explore/…`): it redirects to Setup's cards. */
export const isExploreHash = (hash: string): boolean => firstSegment(hash) === 'explore';

/** The page a hash opens; `intro` is a first visit, which starts on Setup when the hash is empty. */
export function pageFromHash(hash: string, intro = false): PageId {
  const id = firstSegment(hash);
  if (id === '3d') return 'build';
  // a share link opens on Setup, where the shared build is shown
  if (id === 'share') return 'setup';
  // an old Explore link opens Setup, on the cards
  if (id === 'explore') return 'setup';
  // a first visit with no hash starts on Setup, at the "Pick your van" step
  if (intro && id === '') return 'setup';
  return (PAGE_IDS as readonly string[]).includes(id) ? (id as PageId) : 'build';
}
