import { track } from '../analytics';
import type { Recipe } from '../engine/types';
import { vanById } from '../vans';
import { VanPicker } from './VanPicker';

/** The first step for a new visitor: pick a van. Light on purpose: it composes nothing. */
export function SetupIntro({ recipe, setRecipe, onDone }: { recipe: Recipe; setRecipe: (r: Recipe) => void; onDone: () => void }) {
  return (
    <main className="page setup">
      <h1>Pick your van</h1>
      <p className="lede">Everything in the build, from the floor to the wiring, is sized to the van you start with. You can change it later.</p>
      <section className="card">
        <VanPicker
          selected={recipe.van}
          onPick={(id) => {
            setRecipe({ ...recipe, van: id });
            track('van_selected', { van_id: id, make: vanById(id).make, source: 'picker' });
            onDone();
          }}
        />
        <p className="sub">
          <button type="button" onClick={onDone}>Continue with {vanById(recipe.van).name}</button>
        </p>
      </section>
    </main>
  );
}
