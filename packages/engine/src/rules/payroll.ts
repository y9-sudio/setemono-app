import type { DataKind } from "@toki/schema";
import {
  amountBracketsParam,
  booleanParam,
  bracketAmount,
  findVersion,
  numberParam,
  progressiveTax,
  rateBracketsParam,
  referenceDate,
  ruleForYear,
  type AppliedRule,
  type RuleIndex,
} from "./lookup";

/**
 * 給与からの天引き（所得税・住民税・社会保険料）の計算。CLAUDE.md 5.4：その年に有効な制度で計算する。
 * 出典の取れない制度の年は「制度データなし」として、その項目を引かずに記録する（2026-12-06 承認）。
 * 金額はすべて円/年（名目）。
 */

/** 計算した1項目。 */
export interface MoneyItem {
  /** 円/年。status が ok でないときは 0（その項目を引かない・足さない） */
  readonly amount: number;
  /** ok：計算できた / no_data：制度データがない年 / not_applicable：その人にはかからない */
  readonly status: "ok" | "no_data" | "not_applicable";
  /** 使ったデータの種類（史実か、最後の版を延ばしたシナリオか）。ok のときだけ */
  readonly kind?: DataKind;
  /** 使った制度の版（"jp.income_tax@2015-01-01"）。足りなかった制度ID（no_data のとき） */
  readonly basis?: readonly string[];
}

export const NOT_APPLICABLE: MoneyItem = { amount: 0, status: "not_applicable" };

function noData(missing: readonly string[]): MoneyItem {
  return { amount: 0, status: "no_data", basis: missing };
}

/** 史実とシナリオが混ざるときは scenario にする（事実だと誤って示さないため）。 */
export function combineKinds(kinds: readonly (DataKind | undefined)[]): DataKind {
  const order: DataKind[] = ["counterfactual", "scenario", "extrapolation", "projection", "fact"];
  for (const kind of order) if (kinds.includes(kind)) return kind;
  return "fact";
}

function okItem(
  amount: number,
  rules: readonly AppliedRule[],
  extraKinds: DataKind[] = [],
): MoneyItem {
  return {
    amount: Math.round(amount),
    status: "ok",
    kind: combineKinds([...rules.map((rule) => rule.kind), ...extraKinds]),
    basis: rules.map((rule) => `${rule.ruleId}@${rule.effectiveFrom}`),
  };
}

/** 千円未満を切り捨てる（課税所得金額の端数処理）。 */
function floorThousand(value: number): number {
  return Math.floor(value / 1000) * 1000;
}

export const RULE_IDS = {
  incomeTax: "jp.income_tax",
  reconstructionSurtax: "jp.reconstruction_surtax",
  employmentIncomeDeduction: "jp.employment_income_deduction",
  basicDeduction: "jp.basic_deduction",
  residentTax: "jp.resident_tax",
  residentBasicDeduction: "jp.resident_tax_basic_deduction",
  welfarePension: "jp.welfare_pension_insurance",
  employmentInsurance: "jp.employment_insurance",
  oldAgePension: "jp.old_age_pension",
  oldAgePensionCohort: "jp.old_age_pension_birth_cohort",
} as const;

/** 健康保険の制度ID（都道府県ごと。"JP-28214" → "jp-28.health_insurance"）。 */
export function healthInsuranceRuleId(homePlace: string): string | undefined {
  const match = /^([A-Z]{2})-(\d{2})/.exec(homePlace);
  if (match === null) return undefined;
  return `${(match[1] ?? "").toLowerCase()}-${match[2] ?? ""}.health_insurance`;
}

/** その年の給与（円/年）。賞与を分けるのは、2003年3月までの厚生年金保険料が賞与にかからなかったため。 */
export interface Pay {
  readonly scheduled: number;
  readonly bonus: number;
}

export function totalPay(pay: Pay): number {
  return pay.scheduled + pay.bonus;
}

export interface SocialInsurance {
  readonly welfarePension: MoneyItem;
  readonly healthInsurance: MoneyItem;
  readonly employmentInsurance: MoneyItem;
}

/** 社会保険料（被保険者の負担分）。標準報酬月額の等級と上限は入れていない（給与にそのまま料率をかける簡略化）。 */
export function socialInsurance(
  rules: RuleIndex,
  year: number,
  pay: Pay,
  homePlace: string,
): SocialInsurance {
  if (totalPay(pay) <= 0) {
    return {
      welfarePension: NOT_APPLICABLE,
      healthInsurance: NOT_APPLICABLE,
      employmentInsurance: NOT_APPLICABLE,
    };
  }

  const pension = ruleForYear(rules, RULE_IDS.welfarePension, year);
  const welfarePension =
    pension === undefined
      ? noData([RULE_IDS.welfarePension])
      : okItem(
          numberParam(pension, "rate") *
            numberParam(pension, "employee_share") *
            (pay.scheduled + (booleanParam(pension, "bonus_included") ? pay.bonus : 0)),
          [pension],
        );

  const healthId = healthInsuranceRuleId(homePlace);
  const health = healthId === undefined ? undefined : ruleForYear(rules, healthId, year);
  const healthInsurance =
    health === undefined
      ? noData([healthId ?? "health_insurance"])
      : okItem(
          numberParam(health, "rate") * numberParam(health, "employee_share") * totalPay(pay),
          [health],
        );

  const employment = ruleForYear(rules, RULE_IDS.employmentInsurance, year);
  const employmentInsurance =
    employment === undefined
      ? noData([RULE_IDS.employmentInsurance])
      : okItem(numberParam(employment, "worker_rate") * totalPay(pay), [employment]);

  return { welfarePension, healthInsurance, employmentInsurance };
}

export function sumItems(items: readonly MoneyItem[]): number {
  return items.reduce((sum, item) => sum + (item.status === "ok" ? item.amount : 0), 0);
}

/** 給与所得控除。給与の額を超えない。 */
export function employmentIncomeDeduction(
  rules: RuleIndex,
  year: number,
  gross: number,
): MoneyItem {
  if (gross <= 0) return NOT_APPLICABLE;
  const rule = ruleForYear(rules, RULE_IDS.employmentIncomeDeduction, year);
  if (rule === undefined) return noData([RULE_IDS.employmentIncomeDeduction]);
  const deduction = Math.min(gross, bracketAmount(amountBracketsParam(rule, "deduction"), gross));
  return okItem(deduction, [rule]);
}

export interface IncomeTaxResult {
  readonly employmentIncomeDeduction: MoneyItem;
  readonly basicDeduction: MoneyItem;
  /** 課税所得金額（円/年）。所得税を計算できないときは null */
  readonly taxableIncome: number | null;
  /** 所得税（税額控除を引いた後） */
  readonly incomeTax: MoneyItem;
  readonly reconstructionSurtax: MoneyItem;
  /** 所得税から実際に引いた税額控除（住宅ローン控除。円/年） */
  readonly creditApplied: number;
}

/**
 * 所得税（給与所得者。控除は給与所得控除・社会保険料控除・基礎控除だけ。配偶者控除・扶養控除などは入れていない）。
 * 給与所得控除・基礎控除・税率のどれかがない年は、所得税は「制度データなし」。
 * taxCredit は税額控除（住宅ローン控除）。税額を超える分は引かない。復興特別所得税は引いた後の税額にかかる。
 */
export function incomeTax(
  rules: RuleIndex,
  year: number,
  gross: number,
  socialInsurancePaid: number,
  taxCredit = 0,
): IncomeTaxResult {
  if (gross <= 0) {
    return {
      employmentIncomeDeduction: NOT_APPLICABLE,
      basicDeduction: NOT_APPLICABLE,
      taxableIncome: null,
      incomeTax: NOT_APPLICABLE,
      reconstructionSurtax: NOT_APPLICABLE,
      creditApplied: 0,
    };
  }
  const empDeduction = employmentIncomeDeduction(rules, year, gross);
  const basicRule = ruleForYear(rules, RULE_IDS.basicDeduction, year);
  const rateRule = ruleForYear(rules, RULE_IDS.incomeTax, year);
  const totalIncome = gross - empDeduction.amount; // 合計所得金額（給与所得だけの場合）
  const basicDeduction =
    basicRule === undefined
      ? noData([RULE_IDS.basicDeduction])
      : okItem(bracketAmount(amountBracketsParam(basicRule, "deduction"), totalIncome), [
          basicRule,
        ]);

  const missing = [
    ...(empDeduction.status === "no_data" ? [RULE_IDS.employmentIncomeDeduction] : []),
    ...(basicRule === undefined ? [RULE_IDS.basicDeduction] : []),
    ...(rateRule === undefined ? [RULE_IDS.incomeTax] : []),
  ];
  if (missing.length > 0 || rateRule === undefined || basicRule === undefined) {
    return {
      employmentIncomeDeduction: empDeduction,
      basicDeduction,
      taxableIncome: null,
      incomeTax: noData(missing),
      reconstructionSurtax: noData(missing),
      creditApplied: 0,
    };
  }

  const taxableIncome = Math.max(
    0,
    floorThousand(totalIncome - socialInsurancePaid - basicDeduction.amount),
  );
  const taxBeforeCredit = progressiveTax(rateBracketsParam(rateRule, "brackets"), taxableIncome);
  const creditApplied = Math.min(Math.max(0, taxCredit), Math.round(taxBeforeCredit));
  const tax = taxBeforeCredit - creditApplied;
  const kinds = [empDeduction.kind, basicDeduction.kind].filter(
    (kind): kind is DataKind => kind !== undefined,
  );
  const incomeTaxItem = okItem(tax, [rateRule], kinds);

  const surtaxRule = ruleForYear(rules, RULE_IDS.reconstructionSurtax, year);
  const reconstructionSurtax =
    surtaxRule === undefined
      ? NOT_APPLICABLE // 復興特別所得税は 2013〜2037年分の時限措置。それ以外の年はかからない
      : okItem(incomeTaxItem.amount * numberParam(surtaxRule, "rate"), [surtaxRule], kinds);

  return {
    employmentIncomeDeduction: empDeduction,
    basicDeduction,
    taxableIncome,
    incomeTax: incomeTaxItem,
    reconstructionSurtax,
    creditApplied,
  };
}

/** 住民税の計算に使う、前の年の所得の記録。 */
export interface PreviousYearIncome {
  readonly year: number;
  readonly gross: number;
  readonly employmentIncomeDeduction: MoneyItem;
  readonly socialInsurancePaid: number;
  /** 所得税から引ききれなかった住宅ローン控除のうち、翌年の住民税から引く額（円） */
  readonly housingLoanResidentCredit?: number;
}

/**
 * 個人住民税の所得割（前の年の所得に、その年度の税率・基礎控除をあてはめる）。
 * 前の年の住宅ローン控除の繰り越し（housingLoanResidentCredit）は、所得割から引く（所得割を超える分は引かない）。
 * 均等割・調整控除などは入れていない。
 */
export function residentTax(
  rules: RuleIndex,
  year: number,
  previous: PreviousYearIncome | null,
): MoneyItem {
  if (previous === null || previous.gross <= 0) return NOT_APPLICABLE;
  const rateRule = ruleForYear(rules, RULE_IDS.residentTax, year);
  const basicRule = ruleForYear(rules, RULE_IDS.residentBasicDeduction, year);
  const missing = [
    ...(previous.employmentIncomeDeduction.status === "no_data"
      ? [RULE_IDS.employmentIncomeDeduction]
      : []),
    ...(rateRule === undefined ? [RULE_IDS.residentTax] : []),
    ...(basicRule === undefined ? [RULE_IDS.residentBasicDeduction] : []),
  ];
  if (missing.length > 0 || rateRule === undefined || basicRule === undefined)
    return noData(missing);
  const taxable = Math.max(
    0,
    floorThousand(
      previous.gross -
        previous.employmentIncomeDeduction.amount -
        previous.socialInsurancePaid -
        numberParam(basicRule, "amount"),
    ),
  );
  const extra = previous.employmentIncomeDeduction.kind;
  const beforeCredit = taxable * numberParam(rateRule, "income_rate");
  return okItem(
    beforeCredit - Math.min(beforeCredit, previous.housingLoanResidentCredit ?? 0),
    [rateRule, basicRule],
    extra === undefined ? [] : [extra],
  );
}

/** 老齢年金の加入の記録（年ターン単位で数える）。 */
export interface PensionRecord {
  /** 厚生年金の加入月数（2003年3月まで、2003年4月から。年ターンなので2003年は全部「から」に入れる） */
  readonly monthsBefore2003: number;
  readonly monthsFrom2003: number;
  /**
   * 標準報酬を、その年の名目賃金指数で割った値の合計（円/指数）。受け取る年の指数をかけて、
   * 再評価率の代わりにする（再評価率の表は未入力。data/TODO.md）。
   * 2003年3月まで：毎月の給与の合計（賞与は含めない）。2003年4月から：毎月の給与＋賞与。
   */
  readonly indexedPayBefore2003: number;
  readonly indexedPayFrom2003: number;
  /** 国民年金の保険料納付済み月数として数える月数（1961年4月から、20〜59歳。学生の期間も納めたとみなす簡略化） */
  readonly basicMonths: number;
}

export const EMPTY_PENSION_RECORD: PensionRecord = {
  monthsBefore2003: 0,
  monthsFrom2003: 0,
  indexedPayBefore2003: 0,
  indexedPayFrom2003: 0,
  basicMonths: 0,
};

export interface PensionBenefit {
  readonly basic: MoneyItem;
  readonly earningsRelated: MoneyItem;
}

/**
 * 生まれた年に使う経過措置の版（加入可能年数と給付乗率）。誕生日は7月1日とみなす。
 * 表の最初の版（1926年4月2日以後に生まれた人）より前に生まれた人は旧い制度の年金で、計算式を入れていないので、
 * 最初の版で計算した推計（extrapolation）とする（data/TODO.md）。
 */
export function pensionCohortRule(rules: RuleIndex, birthYear: number): AppliedRule | undefined {
  const table = rules.get(RULE_IDS.oldAgePensionCohort);
  if (table === undefined) return undefined;
  const found = findVersion(table, referenceDate(birthYear));
  const version = found ?? table.versions[0];
  if (version === undefined) return undefined;
  return {
    ruleId: RULE_IDS.oldAgePensionCohort,
    effectiveFrom: version.effectiveFrom,
    params: version.params,
    kind: found === undefined ? "extrapolation" : "fact",
  };
}

/**
 * 老齢年金の年額（老齢基礎年金＋老齢厚生年金の報酬比例部分）。
 * 満額はその年度の額、加入可能年数と給付乗率は生年月日ごとの経過措置の表を使う。2000年3月までは引き下げ前の乗率。
 * wageIndex は受け取る年の名目賃金指数（再評価の代わり）。経過的加算・加給年金・在職老齢年金・従前額保障は入れていない。
 */
export function pensionBenefit(
  rules: RuleIndex,
  year: number,
  record: PensionRecord,
  wageIndex: { readonly value: number; readonly kind: DataKind } | undefined,
  birthYear: number,
): PensionBenefit {
  const rule = ruleForYear(rules, RULE_IDS.oldAgePension, year);
  const cohort = pensionCohortRule(rules, birthYear);
  if (rule === undefined || cohort === undefined) {
    const missing = [
      ...(rule === undefined ? [RULE_IDS.oldAgePension] : []),
      ...(cohort === undefined ? [RULE_IDS.oldAgePensionCohort] : []),
    ];
    return { basic: noData(missing), earningsRelated: noData(missing) };
  }
  const fullMonths = numberParam(cohort, "basic_full_months");
  const basic = okItem(
    (numberParam(rule, "basic_full_amount") * Math.min(record.basicMonths, fullMonths)) /
      fullMonths,
    [rule, cohort],
  );
  if (record.monthsBefore2003 + record.monthsFrom2003 === 0) {
    return { basic, earningsRelated: NOT_APPLICABLE };
  }
  if (wageIndex === undefined) return { basic, earningsRelated: noData(["jp.nominal_wage_index"]) };
  // Σ(各月の標準報酬)×乗率 ＝ 平均×月数×乗率。毎月の給与の合計は年額なので、そのまま乗率をかける
  const before2003 = booleanParam(rule, "accrual_rates_before_2000_reform")
    ? "accrual_rate_before_2003_04_old"
    : "accrual_rate_before_2003_04";
  const amount =
    wageIndex.value *
    (record.indexedPayBefore2003 * numberParam(cohort, before2003) +
      record.indexedPayFrom2003 * numberParam(cohort, "accrual_rate_from_2003_04"));
  return { basic, earningsRelated: okItem(amount, [rule, cohort], [wageIndex.kind]) };
}
