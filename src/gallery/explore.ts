/**
 * What the Explore page lists, without React: the gallery and the samples as cards, the van filter,
 * the numbers on a card, and the check every gallery build must pass.
 */
import { compose, type Project } from '../engine/compose';
import type { Recipe } from '../engine/types';
import { checkRecipe } from '../engine/validate';
import { RECIPES } from '../recipes';
import { GALLERY, type GalleryBuild } from '.';

export type CardKind = 'gallery' | 'sample';

export interface ExploreCard {
  kind: CardKind;
  /** the gallery or sample id, also sent with `gallery_build_opened` */
  id: string;
  recipe: Recipe;
  credit?: string;
  note?: string;
  /** a line above the name, such as "The owner's own build" */
  label?: string;
}

/** The owner's family build is the first sample, not a gallery copy (spec §11, decision 7). */
export const OWNER_SAMPLE = 'family-four-transit';
export const OWNER_LABEL = "The owner's own build";

/** "All vans" in the filter. */
export const ALL_VANS = 'all';

/** Gallery cards first, then the samples, only those on `van` unless it is `ALL_VANS`. */
export function exploreCards(van: string, gallery: GalleryBuild[] = GALLERY, samples: Recipe[] = RECIPES): ExploreCard[] {
  const cards: ExploreCard[] = [
    ...gallery.map((g): ExploreCard => ({ kind: 'gallery', id: g.id, recipe: g.recipe, credit: g.credit, note: g.note })),
    ...samples.map((r): ExploreCard => ({ kind: 'sample', id: r.id, recipe: r, label: r.id === OWNER_SAMPLE ? OWNER_LABEL : undefined })),
  ];
  return van === ALL_VANS ? cards : cards.filter((c) => c.recipe.van === van);
}

/** The distinct vans the cards are on, in card order. */
export function vansOf(cards: ExploreCard[]): string[] {
  return [...new Set(cards.map((c) => c.recipe.van))];
}

/** The filter's first value: `van` when a card is on it, otherwise "All vans". */
export function defaultVan(cards: ExploreCard[], van: string): string {
  return cards.some((c) => c.recipe.van === van) ? van : ALL_VANS;
}

export interface CardFacts {
  price: number;
  /** belted seats, when a module says how many; otherwise the seats the van came with, unknown here */
  seats?: number;
  sleeps: number;
}

/** The numbers on a card, from the composed build. */
export function cardFacts(project: Project): CardFacts {
  const seats = project.modules.map((m) => m.def.seats).filter((n): n is number => n !== undefined);
  return {
    price: project.totals.now,
    seats: seats.length ? Math.max(...seats) : undefined,
    sleeps: project.modules.reduce((n, m) => n + (m.def.sleeps ?? 0), 0),
  };
}

const ID = /^[a-z0-9-]{1,64}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;

/**
 * Why each gallery build can't go in, one line per reason; empty when all are fine. A build must
 * pass `checkRecipe`, compose on its own van with no problems and no failing checks, and have an id
 * that no other gallery build or sample uses.
 */
export function galleryErrors(gallery: GalleryBuild[] = GALLERY, samples: Recipe[] = RECIPES): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  const sampleIds = new Set(samples.map((r) => r.id));
  for (const g of gallery) {
    const who = `Gallery build "${g.id}"`;
    if (!ID.test(g.id)) errors.push(`${who}: the id must be lowercase letters, digits and dashes.`);
    if (seen.has(g.id)) errors.push(`${who}: another gallery build has this id.`);
    if (sampleIds.has(g.id)) errors.push(`${who}: a sample has this id.`);
    seen.add(g.id);
    if (!DAY.test(g.added) || Number.isNaN(Date.parse(g.added))) errors.push(`${who}: "added" must be a date, YYYY-MM-DD.`);
    if (g.credit !== undefined && (EMAIL.test(g.credit) || g.credit.length > 40)) errors.push(`${who}: the credit must be a first name or handle, never an email.`);
    const checked = checkRecipe(g.recipe, who);
    if (!checked.ok) {
      errors.push(checked.error);
      continue;
    }
    const p = compose(checked.recipe);
    if (p.van.id !== g.recipe.van) errors.push(`${who}: composed on ${p.van.id}, not its own van ${g.recipe.van}.`);
    for (const problem of p.problems) errors.push(`${who}: ${problem}`);
    for (const c of p.checks) if (c.status === 'fail') errors.push(`${who}: fails the check "${c.label}" (${c.value}).`);
  }
  return errors;
}
