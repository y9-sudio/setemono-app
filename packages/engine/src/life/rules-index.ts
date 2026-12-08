import type { SimulationContext } from "../core/context";
import { indexRules, type RuleIndex } from "../rules/lookup";

const ruleIndexCache = new WeakMap<object, RuleIndex>();

/** 制度データを制度IDで引ける形にする（同じデータなら作り直さない）。 */
export function rulesOf(ctx: SimulationContext): RuleIndex {
  const rules = ctx.data.rules ?? [];
  let index = ruleIndexCache.get(rules);
  if (index === undefined) {
    index = indexRules(rules);
    ruleIndexCache.set(rules, index);
  }
  return index;
}
