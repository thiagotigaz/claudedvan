import type { Recipe } from '../engine/types';

/**
 * A build the owner picked for Explore. One file per build, `src/gallery/<id>.ts`, exporting one of
 * these, and listed in `GALLERY` below. `gallery.test.ts` checks every entry the way share links and
 * build files are checked, and composes it on its van.
 */
export interface GalleryBuild {
  /** lowercase letters, digits and dashes; never the id of a sample */
  id: string;
  recipe: Recipe;
  /** a first name or handle, only if the submitter gave one. Never an email. */
  credit?: string;
  /** a line from the owner about the build */
  note?: string;
  /** the day it joined the gallery, YYYY-MM-DD */
  added: string;
}

/** Newest first. Empty until the first submission is merged: Explore still shows the samples. */
export const GALLERY: GalleryBuild[] = [];
