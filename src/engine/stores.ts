/**
 * The stores the owner buys from first. Parts can also list reputable specialty or maker sites as
 * alternatives in the same Group; the default row for each part is the best value, preferably
 * from one of these. Avoid unknown websites.
 */
export const PREFERRED_STORES = ['amazon.com', 'homedepot.com', 'lowes.com', 'grainger.com', 'aliexpress.com', 'aliexpress.us', 'etrailer.com'];

export const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/** True when a link goes to one of the preferred stores. */
export const preferredStore = (link: string) => {
  const host = hostOf(link);
  return PREFERRED_STORES.some((s) => host === s || host.endsWith(`.${s}`));
};
