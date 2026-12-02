import { alternatives, item, type CatalogItem } from './catalog';
import type { Project } from './compose';
import type { Step } from './types';
import { TOOLS, toolItemId, type ToolDef } from '../tools';

export interface ToolUse {
  tool: ToolDef;
  /** the build's steps that call for it, in build order */
  steps: Step[];
  /** shown only because it can stand in for these tools, which the steps do call for */
  standsIn: ToolDef[];
  /** the default buying option, and every option cheapest first */
  item?: CatalogItem;
  options: CatalogItem[];
  /** already on the build's shopping list, so not counted again */
  onList: boolean;
}

/**
 * The tools this build needs: every tool a step names, the ones every build needs, the cheaper
 * tools that can stand in for them, and the add-ons those go with. In the order of `TOOLS`.
 */
export function toolsFor(project: Project): ToolUse[] {
  const steps = new Map<string, Step[]>();
  for (const s of project.steps) for (const id of s.tools ?? []) steps.set(id, [...(steps.get(id) ?? []), s]);

  const shown = new Set(TOOLS.filter((t) => steps.has(t.id) || t.always).map((t) => t.id));
  // a stand-in for a stand-in shows too (the circular saw for the track saw), so repeat until nothing changes
  for (let grew = true; grew; ) {
    grew = false;
    for (const t of TOOLS) {
      if (shown.has(t.id)) continue;
      if (TOOLS.some((o) => shown.has(o.id) && o.instead?.includes(t.id)) || (t.with && shown.has(t.with))) {
        shown.add(t.id);
        grew = true;
      }
    }
  }

  const onList = new Set(project.bom.map((l) => l.item));
  return TOOLS.filter((t) => shown.has(t.id)).map((tool) => {
    const id = toolItemId(tool);
    const own = steps.get(tool.id) ?? [];
    const options = alternatives(id);
    return {
      tool,
      steps: own,
      standsIn: own.length || tool.always ? [] : TOOLS.filter((o) => shown.has(o.id) && o.instead?.includes(tool.id)),
      item: item(id),
      // a row with no group has no alternatives, only itself
      options: options.length ? options : [item(id)].filter((x): x is CatalogItem => !!x),
      onList: [id, ...options.map((a) => a.id)].some((x) => onList.has(x)),
    };
  });
}
