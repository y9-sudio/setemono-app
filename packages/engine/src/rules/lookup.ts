import type {
  AmountBracket,
  DataKind,
  InstitutionRuleTable,
  InstitutionRuleVersion,
  RateBracket,
  RuleParamValue,
} from "@toki/schema";

/**
 * 制度データを史実として使う最後の年。これより後の年は、データに版があっても
 * 「最後の版が続く」という標準シナリオの仮定として扱う（2026-12-06 承認。令和8年分以後の
 * 税制改正がまだ入っていないため、2026年も含めてシナリオにそろえる）。
 */
export const RULES_FACT_THROUGH_YEAR = 2025;

/**
 * その年の計算に使う日。年ターンは1年ごとなので、年の途中で版が変わる制度は
 * 7月1日に有効な版で1年分を計算する（計算の簡略化。DESIGN.md に記録）。
 */
export function referenceDate(year: number): string {
  return `${String(year).padStart(4, "0")}-07-01`;
}

/** ある日に有効な版。最初の版より前の日、または失効した後の空白の期間は undefined。 */
export function findVersion(
  table: InstitutionRuleTable,
  date: string,
): InstitutionRuleVersion | undefined {
  let found: InstitutionRuleVersion | undefined;
  for (const version of table.versions) {
    if (version.effectiveFrom <= date) found = version;
  }
  if (found?.effectiveUntil !== undefined && found.effectiveUntil <= date) return undefined;
  return found;
}

/** その年に使う制度の版と、その種類（史実か、最後の版を延ばしたシナリオか）。 */
export interface AppliedRule {
  readonly ruleId: string;
  readonly effectiveFrom: string;
  readonly params: Readonly<Record<string, RuleParamValue>>;
  readonly kind: DataKind;
}

/** 制度IDで引ける形にした制度データ。 */
export type RuleIndex = ReadonlyMap<string, InstitutionRuleTable>;

export function indexRules(rules: readonly InstitutionRuleTable[]): RuleIndex {
  return new Map(rules.map((rule) => [rule.id, rule]));
}

/** その年に有効な版。制度データがない年は undefined（推測で埋めない。ルール1）。 */
export function ruleForYear(rules: RuleIndex, id: string, year: number): AppliedRule | undefined {
  const table = rules.get(id);
  if (table === undefined) return undefined;
  const version = findVersion(table, referenceDate(year));
  if (version === undefined) return undefined;
  return {
    ruleId: id,
    effectiveFrom: version.effectiveFrom,
    params: version.params,
    kind: year > RULES_FACT_THROUGH_YEAR ? "scenario" : "fact",
  };
}

export function numberParam(rule: AppliedRule, name: string): number {
  const value = rule.params[name];
  if (typeof value !== "number") {
    throw new Error(
      `制度 ${rule.ruleId}（${rule.effectiveFrom}）のパラメータ ${name} が数値ではありません`,
    );
  }
  return value;
}

export function booleanParam(rule: AppliedRule, name: string): boolean {
  const value = rule.params[name];
  if (typeof value !== "boolean") {
    throw new Error(
      `制度 ${rule.ruleId}（${rule.effectiveFrom}）のパラメータ ${name} が真偽値ではありません`,
    );
  }
  return value;
}

function isRateBracketTable(value: RuleParamValue | undefined): value is RateBracket[] {
  return Array.isArray(value) && value.every((entry) => !("amount" in entry));
}

function isAmountBracketTable(value: RuleParamValue | undefined): value is AmountBracket[] {
  return Array.isArray(value) && value.every((entry) => "amount" in entry);
}

export function rateBracketsParam(rule: AppliedRule, name: string): readonly RateBracket[] {
  const value = rule.params[name];
  if (!isRateBracketTable(value)) {
    throw new Error(
      `制度 ${rule.ruleId}（${rule.effectiveFrom}）のパラメータ ${name} が累進表ではありません`,
    );
  }
  return value;
}

export function amountBracketsParam(rule: AppliedRule, name: string): readonly AmountBracket[] {
  const value = rule.params[name];
  if (!isAmountBracketTable(value)) {
    throw new Error(
      `制度 ${rule.ruleId}（${rule.effectiveFrom}）のパラメータ ${name} が区分表ではありません`,
    );
  }
  return value;
}

/** 超過累進の税額（各段の幅に、その段の税率をかけて足す）。 */
export function progressiveTax(brackets: readonly RateBracket[], taxable: number): number {
  if (taxable <= 0) return 0;
  let tax = 0;
  let lower = 0;
  for (const bracket of brackets) {
    const upper = bracket.upTo ?? Number.POSITIVE_INFINITY;
    if (taxable > lower) tax += (Math.min(taxable, upper) - lower) * bracket.rate;
    if (taxable <= upper) break;
    lower = upper;
  }
  return tax;
}

/** 区分表の値（x を含む段の rate × x + amount）。 */
export function bracketAmount(brackets: readonly AmountBracket[], x: number): number {
  const bracket =
    brackets.find((candidate) => candidate.upTo === null || x <= candidate.upTo) ?? brackets.at(-1);
  if (bracket === undefined) throw new Error("区分表が空です");
  return bracket.rate * x + bracket.amount;
}
