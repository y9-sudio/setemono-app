import type { DataKind, HouseType } from "@toki/schema";
import {
  amountBracketsParam,
  bracketAmount,
  numberParam,
  ruleForYear,
  type AppliedRule,
  type RuleIndex,
} from "./lookup";
import type { MoneyItem } from "./payroll";

/**
 * 住宅ローン控除（住宅取得促進税制・住宅借入金等特別控除）。新築住宅だけ。
 * 住み始めた年の版（data/countries/jp/rules/housing_loan_deduction.json）を、控除の期間中ずっと使う。
 * 控除額 ＝ 区分表（その期の phase_N）に、年末の残高（上限 balance_cap まで）をあてはめた値。
 */

export const HOUSING_LOAN_DEDUCTION_RULE_ID = "jp.housing_loan_deduction";

/** 住んだ年に決まる、控除の条件（住宅の種類・床面積・世帯の要件）。 */
export interface DeductionPlan {
  readonly moveInYear: number;
  /** 使う版の施行日 */
  readonly ruleFrom: string;
  readonly kind: DataKind;
  /** 控除を受けられるか（床面積・残高の上限が0円などで受けられないときは false） */
  readonly eligible: boolean;
  /** 受けられないときの理由 */
  readonly reason?: string;
  /** 控除を受けられる年数 */
  readonly years: number;
  /** 年末残高の上限（円） */
  readonly balanceCap: number;
  /** 1期目に認定住宅の区分表（phase_1_certified）を使うか */
  readonly certifiedPhase: boolean;
  /** 公的機関（旧住宅金融公庫）からの借入金か（1987年までは残高の半分だけ算入） */
  readonly publicLoan: boolean;
  /** 住宅の対価の額から消費税額を除いた額（円。その版に対価の額による上限があるときだけ） */
  readonly priceExcludingTax: number | null;
}

export interface DeductionPlanInput {
  readonly houseType: HouseType;
  readonly floorArea: number;
  /** 土地の値段（円。消費税はかからない） */
  readonly landPrice: number;
  /** 建物の値段（円。消費税を含む） */
  readonly buildingPrice: number;
  readonly publicLoan: boolean;
  /** 住んだ年の年末の年齢（夫婦のどちらかが40歳未満の要件に使う。配偶者は同い年とする） */
  readonly age: number;
  readonly married: boolean;
  /** 住んだ年に19歳未満の子がいるか */
  readonly hasYoungChild: boolean;
}

function optionalNumber(rule: AppliedRule, name: string): number | undefined {
  return rule.params[name] === undefined ? undefined : numberParam(rule, name);
}

/** 住宅の種類に応じた残高の上限。入居年の版にその種類の区分がなければ、一般の住宅の上限。 */
function balanceCapFor(rule: AppliedRule, input: DeductionPlanInput): number {
  const general = numberParam(rule, "balance_cap");
  if (input.houseType === "general") return general;
  const base = optionalNumber(rule, `balance_cap_${input.houseType}`) ?? general;
  const childAge = optionalNumber(rule, "family_child_age_below");
  const spouseAge = optionalNumber(rule, "family_spouse_age_below");
  const family =
    (childAge !== undefined && input.hasYoungChild) ||
    (spouseAge !== undefined && input.married && input.age < spouseAge);
  if (!family) return base;
  return optionalNumber(rule, `family_balance_cap_${input.houseType}`) ?? base;
}

/** 住んだ年に、控除の条件を決める。制度データのない年は undefined（制度データなし）。 */
export function planDeduction(
  rules: RuleIndex,
  moveInYear: number,
  input: DeductionPlanInput,
): DeductionPlan | undefined {
  const rule = ruleForYear(rules, HOUSING_LOAN_DEDUCTION_RULE_ID, moveInYear);
  if (rule === undefined) return undefined;
  const balanceCap = balanceCapFor(rule, input);
  const minArea = optionalNumber(rule, "floor_area_min");
  const maxArea = optionalNumber(rule, "floor_area_max");
  const taxRate = optionalNumber(rule, "consumption_tax_rate");
  let reason: string | undefined;
  if (minArea !== undefined && input.floorArea < minArea) {
    reason = `床面積が${minArea}m²未満なので、この年の制度では対象外`;
  } else if (maxArea !== undefined && input.floorArea > maxArea) {
    reason = `床面積が${maxArea}m²を超えるので、この年の制度では対象外`;
  } else if (balanceCap <= 0) {
    reason = "この年に住み始めたこの種類の住宅は、借入限度額が0円";
  }
  return {
    moveInYear,
    ruleFrom: rule.effectiveFrom,
    kind: rule.kind,
    eligible: reason === undefined,
    ...(reason === undefined ? {} : { reason }),
    years: numberParam(rule, "deduction_years"),
    balanceCap,
    certifiedPhase:
      input.houseType === "certified" && rule.params.phase_1_certified !== undefined,
    publicLoan: input.publicLoan,
    priceExcludingTax:
      taxRate === undefined
        ? null
        : Math.round(input.landPrice + input.buildingPrice / (1 + taxRate)),
  };
}

/** その年の控除。 */
export interface YearDeduction {
  /** 所得税から引ける控除額（円/年） */
  readonly item: MoneyItem;
  /** 所得税から引ききれない額を住民税から引くときの割合と上限（制度にないときは 0） */
  readonly residentRate: number;
  readonly residentCap: number;
  /** 控除がない年の理由（期間が終わった・所得の要件など） */
  readonly reason?: string;
}

const NONE: Omit<YearDeduction, "item" | "reason"> = { residentRate: 0, residentCap: 0 };

function notApplicable(reason: string, basis?: string): YearDeduction {
  return {
    item: { amount: 0, status: "not_applicable", ...(basis ? { basis: [basis] } : {}) },
    ...NONE,
    reason,
  };
}

/**
 * 控除の yearIndex 年目（住んだ年が1年目）の控除額。yearEndBalance はその年の年末の残高、
 * totalIncome はその年の合計所得金額（給与所得だけ）。
 */
export function deductionForYear(
  rules: RuleIndex,
  plan: DeductionPlan,
  yearIndex: number,
  yearEndBalance: number,
  totalIncome: number,
): YearDeduction {
  if (!plan.eligible) return notApplicable(plan.reason ?? "対象外");
  if (yearIndex < 1 || yearIndex > plan.years) return notApplicable("控除の期間が終わった");
  if (yearEndBalance <= 0) return notApplicable("ローンを返し終わった");
  const rule = ruleForYear(rules, HOUSING_LOAN_DEDUCTION_RULE_ID, plan.moveInYear);
  if (rule === undefined || rule.effectiveFrom !== plan.ruleFrom) {
    return {
      item: { amount: 0, status: "no_data", basis: [HOUSING_LOAN_DEDUCTION_RULE_ID] },
      ...NONE,
    };
  }
  const basis = `${rule.ruleId}@${rule.effectiveFrom}`;
  if (totalIncome > numberParam(rule, "income_limit")) {
    return notApplicable("合計所得金額が所得の要件を超えた", basis);
  }

  let phase = 0;
  let through = 0;
  for (let n = 1; n <= 3; n += 1) {
    const years = optionalNumber(rule, `phase_${n}_years`);
    if (years === undefined) break;
    through += years;
    if (yearIndex <= through) {
      phase = n;
      break;
    }
  }
  if (phase === 0) return notApplicable("控除の期間が終わった", basis);

  const weight = plan.publicLoan ? numberParam(rule, "public_loan_weight") : 1;
  const balance = Math.min(yearEndBalance * weight, plan.balanceCap);
  const brackets = amountBracketsParam(
    rule,
    phase === 1 && plan.certifiedPhase ? "phase_1_certified" : `phase_${phase}`,
  );
  let amount = bracketAmount(brackets, balance);
  if (optionalNumber(rule, "price_limit_phase") === phase && plan.priceExcludingTax !== null) {
    const limit =
      (Math.min(plan.priceExcludingTax, plan.balanceCap) * numberParam(rule, "price_limit_rate")) /
      numberParam(rule, "price_limit_divisor");
    amount = Math.min(amount, limit);
  }
  return {
    item: { amount: Math.floor(amount), status: "ok", kind: rule.kind, basis: [basis] },
    residentRate: optionalNumber(rule, "resident_tax_rate") ?? 0,
    residentCap: optionalNumber(rule, "resident_tax_cap") ?? 0,
  };
}
