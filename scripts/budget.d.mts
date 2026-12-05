export type Budgets = { [name: string]: number };
export type Row = { name: string; kb: number; budget: number; ok: boolean };
export type BudgetResult = { rows: Row[]; violations: string[]; table: string };

export function checkBudget(bundle: Record<string, any>, budgets: Budgets): BudgetResult;
