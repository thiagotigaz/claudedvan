import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { track } from '../analytics';
import { allBuildsFile, allBuildsFileName, fileText, fileTooBig, markBackedUp, oneBuildFile, oneBuildFileName, openedMessage, readBuildFile } from '../builds/file';
import type { Removed } from '../builds/session';
import type { BuildsStore } from '../builds/store';
import { compose, type Project } from '../engine/compose';
import type { Recipe } from '../engine/types';
import { ago, usd } from '../model/format';
import { forBuild, type Purchase, type PurchasesStore } from '../purchases/store';
import { vanById } from '../vans';
import { VanPicker } from './VanPicker';

/** What My builds shows and the actions it calls; `App.tsx` owns the store and does the work. */
export interface MyBuildsApi {
  store: BuildsStore;
  /** what was bought, per build: My builds shows what each build has spent */
  purchases: PurchasesStore;
  /** a build just deleted, while its Undo is still open */
  removed: Removed | null;
  /** false once this browser fails to save the builds (storage full or blocked) */
  saving: boolean;
  open: (id: string) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  undo: () => void;
  /** "New build" on this van */
  create: (vanId: string) => void;
  /** "Open a file": adds every build with its purchases, or none and says why */
  addFromFile: (recipes: Recipe[], purchases: Purchase[][]) => string | null;
  /** Compare's \"Save as a new build\": a recipe on another van, added as a build while the open one stays open; the new id, or null */
  saveCompared: (recipe: Recipe) => string | null;
}

/** Save text as a file, through a Blob and an `<a download>`: nothing leaves the browser. */
function saveFile(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  // Firefox only follows a link that is in the page
  document.body.append(a);
  a.click();
  a.remove();
  // Safari may still be reading the Blob when click() returns
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Download one build with its purchases, and note today as its backup day (the Budget reminder reads it). */
export function downloadBuildFile(recipe: Recipe, id: string, purchases: Purchase[]) {
  saveFile(oneBuildFileName(recipe.name), fileText(oneBuildFile(recipe, new Date(), purchases)));
  try {
    markBackedUp(localStorage, [id]);
  } catch {
    // no storage: the reminder keeps showing
  }
  track('build_file_downloaded', { count: 1 });
}

/** Each saved build composed once per version of its recipe, for its price here and in Compare builds. */
const projects = new WeakMap<Recipe, Project | null>();
export function projectOf(recipe: Recipe): Project | null {
  if (!projects.has(recipe)) {
    let p: Project | null = null;
    try {
      p = compose(recipe);
    } catch (e) {
      console.warn(`Couldn't compose the saved build "${recipe.name}"`, e);
    }
    projects.set(recipe, p);
  }
  return projects.get(recipe) ?? null;
}

/** What a build has spent: the plain sum of what was paid. `undefined` when nothing was bought. */
export function spentOf(store: PurchasesStore, buildId: string): number | undefined {
  const list = forBuild(store, buildId);
  if (list.length === 0) return undefined;
  const spent = Math.round(list.reduce((s, p) => s + p.paid, 0) * 100) / 100;
  return spent > 0 ? spent : undefined;
}

/** The one-time note about where builds live (story B12), dismissed under this key. */
const NOTED_KEY = 'camper-workbench.persist-noted';
const readNoted = () => {
  try {
    return localStorage.getItem(NOTED_KEY) !== null;
  } catch {
    return false;
  }
};

/** Names past 40 characters are cut; the whole name is on hover. */
const NAME_MAX = 40;
const short = (name: string) => (name.length > NAME_MAX ? `${name.slice(0, NAME_MAX - 1).trimEnd()}…` : name);

/**
 * My builds, on top of the Setup "My builds, share and save" section: every build this browser
 * keeps, with Open, Duplicate, Download and Delete (with Undo), "New build" from the van picker,
 * and "Open a file" and "Download all". Everything that changes the builds is disabled while a
 * shared build is previewed; downloads still work.
 */
export function MyBuilds({ my, recipe, project, readOnly, onCompare }: { my: MyBuildsApi; recipe: Recipe; project: Project; readOnly: boolean; onCompare?: () => void }) {
  const { store } = my;
  const [confirming, setConfirming] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [noted, setNoted] = useState(readNoted);
  // the one line "Open a file" leaves: what it added, or why it added nothing
  const [opened, setOpened] = useState<{ text: string; bad: boolean } | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  // the first change to any build, or a second build, brings the note (a build without `from` came from before the list)
  const changed = store.builds.length > 1 || store.builds.some((b) => b.updatedAt !== b.createdAt || !b.from);
  const last = store.builds.length === 1;
  const now = new Date();
  const prices = useMemo(
    () => new Map(store.builds.map((b) => [b.id, (b.recipe === recipe ? project : projectOf(b.recipe))?.totals.now])),
    [store.builds, recipe, project],
  );

  const dismissNote = () => {
    setNoted(true);
    try {
      localStorage.setItem(NOTED_KEY, '1');
    } catch {
      // not saving anyway: the note stays away for this visit
    }
  };

  const downloadOne = (r: Recipe, id: string) => downloadBuildFile(r, id, forBuild(my.purchases, id));
  const downloadAll = () => {
    const now = new Date();
    saveFile(allBuildsFileName(now), fileText(allBuildsFile(store.builds.map((b) => b.recipe), now, store.builds.map((b) => forBuild(my.purchases, b.id)))));
    try {
      markBackedUp(localStorage, store.builds.map((b) => b.id), now);
    } catch {
      // no storage: the reminder keeps showing
    }
    track('build_file_downloaded', { count: store.builds.length });
  };

  const openFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    // cleared, so picking the same file again still fires a change
    input.value = '';
    if (!file) return;
    const refuse = (why: string) => {
      setOpened({ text: `Couldn't open ${file.name}. ${why}`, bad: true });
      track('build_file_opened', { valid: 'no', count: 0 });
    };
    const big = fileTooBig(file.size);
    if (big) return refuse(big);
    let text: string;
    try {
      text = await file.text();
    } catch {
      return refuse("The browser couldn't read it.");
    }
    const r = readBuildFile(text);
    if (!r.ok) return refuse(r.error);
    const failed = my.addFromFile(r.recipes, r.purchases);
    if (failed) return refuse(failed);
    setOpened({ text: openedMessage(r.recipes, r.droppedSwaps, r.droppedFinishes), bad: false });
    track('build_file_opened', { valid: 'yes', count: r.recipes.length });
  };

  return (
    <div className="mybuilds">
      <div className="mb-head">
        <h3>My builds <span className="muted">· {store.builds.length}</span></h3>
        <button type="button" onClick={() => setPicking((v) => !v)} disabled={readOnly} aria-expanded={picking}>New build</button>
        {onCompare && store.builds.length >= 2 && <button type="button" onClick={onCompare}>Compare builds</button>}
      </div>
      {!my.saving ? (
        <p className="mb-note fail" role="alert">
          <span>This browser isn't saving builds. Download them to keep them.</span>
          <button type="button" className="mini" onClick={downloadAll}>Download all</button>
        </p>
      ) : (
        changed && !noted && (
          <p className="mb-note">
            <span>Your builds live in this browser only. Download them to keep a copy.</span>
            <button type="button" className="mini" onClick={() => {
              downloadAll();
              dismissNote();
            }}>Download all</button>
            <button type="button" className="mini" onClick={dismissNote}>Got it</button>
          </p>
        )
      )}
      {my.removed && (
        <p className="mb-note mb-undo" role="status">
          <span>Deleted “{short(my.removed.build.recipe.name)}”.</span>
          <button type="button" onClick={my.undo} disabled={readOnly}>Undo</button>
        </p>
      )}
      {picking && !readOnly && (
        <div className="mb-new">
          <p className="sub">Pick the van for the new build. It starts from the first sample for that van; your other builds stay.</p>
          <VanPicker
            selected={recipe.van}
            onPick={(id) => {
              setPicking(false);
              my.create(id);
            }}
            foldMakes
          />
          <p><button type="button" onClick={() => setPicking(false)}>Cancel</button></p>
        </div>
      )}
      <ul className="mb-list">
        {store.builds.map((b) => {
          const on = b.id === store.active;
          const price = prices.get(b.id);
          const van = vanById(b.recipe.van);
          const spent = spentOf(my.purchases, b.id);
          const hasPurchases = forBuild(my.purchases, b.id).length > 0;
          return (
            <li key={b.id} className={`mb-row${on ? ' on' : ''}`} aria-current={on ? 'true' : undefined}>
              <div className="mb-main">
                <span className="mb-name" title={b.recipe.name}>{short(b.recipe.name)}</span>
                <span className="mb-meta">
                  <span className="mb-van" title={van.name}>{van.name}</span>
                  <span className="mono">{price === undefined ? '—' : usd(price)}</span>
                  {spent !== undefined && <span className="mono mb-spent">spent {usd(spent)}</span>}
                  <span title={new Date(b.updatedAt).toLocaleString('en-US')}>{ago(b.updatedAt, now)}</span>
                </span>
              </div>
              {confirming === b.id ? (
                <div className="mb-actions">
                  <span className="mb-ask">Delete this build?</span>
                  <button type="button" className="danger" onClick={() => {
                    setConfirming(null);
                    my.remove(b.id);
                  }} disabled={readOnly}>Delete</button>
                  <button type="button" onClick={() => setConfirming(null)}>Keep</button>
                </div>
              ) : (
                <div className="mb-actions">
                  {on ? <span className="mb-tag">Open now</span> : <button type="button" onClick={() => my.open(b.id)} disabled={readOnly}>Open</button>}
                  <button type="button" onClick={() => my.duplicate(b.id)} disabled={readOnly}>Duplicate</button>
                  <button type="button" onClick={() => downloadOne(b.recipe, b.id)} title={hasPurchases ? 'Save this build as a file, finished steps, swapped parts and purchases included' : 'Save this build as a file, finished steps and swapped parts included'}>Download</button>
                  {hasPurchases && <span className="muted">Includes purchases</span>}
                  <span title={last ? "The last build can't be deleted." : undefined}>
                    <button type="button" onClick={() => setConfirming(b.id)} disabled={readOnly || last}>Delete</button>
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mb-files">
        <button type="button" onClick={() => picker.current?.click()} disabled={readOnly}>Open a file</button>
        <button type="button" onClick={downloadAll} title="Save every build in one file">Download all</button>
        <input ref={picker} type="file" accept=".json,application/json" hidden onChange={openFile} aria-label="Open a build file" />
      </div>
      {opened && (
        <p className={`mb-note${opened.bad ? ' fail' : ''}`} role={opened.bad ? 'alert' : 'status'}>
          <span>{opened.text}</span>
          <button type="button" className="mini" onClick={() => setOpened(null)}>Dismiss</button>
        </p>
      )}
    </div>
  );
}
