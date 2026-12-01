/**
 * The stores the owner trusts. Catalog links go to one of these; a part sold only by its maker
 * may link the maker's own site if its Notes start with "Maker only:".
 */
export const STORES = ['amazon.com', 'homedepot.com', 'lowes.com', 'grainger.com', 'aliexpress.com', 'aliexpress.us'];

export const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/** True when a catalog link goes to a trusted store, or to the maker of a maker-only part. */
export const linkAllowed = (link: string, notes: string) => {
  if (!link) return true;
  const host = hostOf(link);
  return STORES.some((s) => host === s || host.endsWith(`.${s}`)) || /^Maker only:/i.test(notes.trim());
};
