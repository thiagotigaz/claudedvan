import { expect, it } from 'vitest';
import { RECIPES } from '../recipes';

// placeholder left by a scratch file that could not be deleted with the available tools; delete this file
it('the family recipe starts the galley counter over the tank', () => {
  expect(RECIPES[0].values['galley-build.start']).toBe('over');
});
