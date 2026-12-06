import { LIFE_CATEGORIES, type Allocation, type LifeCategory } from "@toki/schema";
import type { SimulationContext } from "../core/context";
import type { FiredEvent } from "../core/interrupts";
import type { GameState } from "../core/state";
import { indexRules, ruleForYear, numberParam, type RuleIndex } from "../rules/lookup";
import {
  incomeTax,
  NOT_APPLICABLE,
  pensionBenefit,
  residentTax,
  RULE_IDS,
  socialInsurance,
  sumItems,
  totalPay,
  type MoneyItem,
  type Pay,
  type PensionRecord,
  type PreviousYearIncome,
} from "../rules/payroll";
import { firedEvent, outcomeChance, type LifeCourse } from "./course";
import { indicatorAt, LIFE_INDICATORS, livingCostBase, type LivingCostBase } from "./economy";
import { councilWinProbability, effort, LIFE_EVENT_IDS } from "./events";
import { LIFE_PARAMS } from "./params";
import type {
  Abilities,
  CategoryAmounts,
  Family,
  HousingStatus,
  Position,
  ProtagonistState,
  YearMoney,
} from "./types";
import { averageEarnings, scalePay, skillFactor } from "./wages";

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

function option(events: readonly FiredEvent[], id: string): string | null | undefined {
  const event = firedEvent(events, id);
  return event === undefined ? undefined : event.appliedOption;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** 世帯の人数（本人＋配偶者＋世帯にいる子ども）。 */
export function householdSize(family: Family, year: number): number {
  const children = family.childBirthYears.filter(
    (birth) => year - birth < LIFE_PARAMS.household.childLeavesAtAge,
  ).length;
  return 1 + (family.married ? 1 : 0) + children;
}

function updateFamily(prev: Family, year: number, events: readonly FiredEvent[]): Family {
  let family = prev;
  if (!family.married && option(events, LIFE_EVENT_IDS.marriage) === "marry") {
    family = { ...family, married: true, marriedYear: year };
  }
  if (family.married && option(events, LIFE_EVENT_IDS.childBirth) === "have") {
    family = { ...family, childBirthYears: [...family.childBirthYears, year] };
  }
  return family;
}

function updateHousing(
  prev: HousingStatus,
  course: LifeCourse,
  family: Family,
  allocation: Allocation | null,
): HousingStatus {
  if (prev === "rent") return "rent";
  if (family.married) return "rent";
  const { moveOutAge, moveOutHousingShare } = LIFE_PARAMS.household;
  const wantsToMove =
    allocation !== null &&
    (allocation.money.housing >= moveOutHousingShare ||
      allocation.time.housing >= moveOutHousingShare);
  return course.stage === "working" && (course.age ?? 0) >= moveOutAge && wantsToMove
    ? "rent"
    : prev;
}

function emptyAmounts(): Record<LifeCategory, number> {
  return { housing: 0, learning: 0, work: 0, family: 0, finance: 0, health: 0, community: 0 };
}

/** 余ったお金を配分どおりに分ける（端数は「お金」に入れて合計を保つ）。 */
function splitSurplus(surplus: number, allocation: Allocation | null): CategoryAmounts {
  const amounts = emptyAmounts();
  if (surplus <= 0 || allocation === null) {
    if (surplus > 0) amounts.finance = surplus;
    return amounts;
  }
  let assigned = 0;
  for (const category of LIFE_CATEGORIES) {
    if (category === "finance") continue;
    amounts[category] = Math.floor((surplus * allocation.money[category]) / 100);
    assigned += amounts[category];
  }
  amounts.finance = surplus - assigned;
  return amounts;
}

function noDataItem(missing: string): MoneyItem {
  return { amount: 0, status: "no_data", basis: [missing] };
}

interface MoneyResult {
  readonly money: YearMoney;
  readonly incomeRecord: PreviousYearIncome | null;
  readonly base: LivingCostBase | undefined;
  readonly payShare: number;
}

/** 手順6のお金：給与 → 税・社会保険料 → 手取り → 生活費 → 余りを配分どおりに使う。 */
function computeMoney(
  state: GameState,
  year: number,
  ctx: SimulationContext,
  course: LifeCourse,
  family: Family,
  housing: HousingStatus,
  allocation: Allocation | null,
  events: readonly FiredEvent[],
): MoneyResult {
  const prev = state.protagonist;
  const rules = rulesOf(ctx);
  const age = course.age ?? 0;
  const base = livingCostBase(ctx, year, state);
  const illness = option(events, LIFE_EVENT_IDS.illness);

  // 給与
  let pay: Pay = { scheduled: 0, bonus: 0 };
  let gross: MoneyItem = NOT_APPLICABLE;
  let payShare = 0;
  if (course.stage === "working" || course.stage === "unemployed") {
    payShare =
      (course.stage === "unemployed" ? LIFE_PARAMS.wages.jobLossPayShare : 1) *
      (illness === "rest" ? LIFE_PARAMS.wages.illnessRestPayShare : 1);
    const education = course.education === "university" ? "university" : "high_school";
    const average = averageEarnings(ctx, education, age, year, state);
    if (average === undefined) {
      gross = noDataItem(LIFE_INDICATORS.wageIndex);
      payShare = 0;
    } else {
      pay = scalePay(average.pay, skillFactor(workSkillAtStart(prev, course)) * payShare);
      gross = {
        amount: totalPay(pay),
        status: "ok",
        kind: average.kind,
        basis: ["jp.annual_earnings_by_age_education", LIFE_INDICATORS.wageIndex],
      };
    }
  }

  const social = socialInsurance(rules, year, pay, ctx.initial.homePlace);
  const socialPaid = sumItems([
    social.welfarePension,
    social.healthInsurance,
    social.employmentInsurance,
  ]);
  const tax = incomeTax(rules, year, totalPay(pay), socialPaid);
  const resident = residentTax(rules, year, prev.incomeRecord);

  // 年金（引退後）
  const wageIndex = indicatorAt(ctx, LIFE_INDICATORS.wageIndex, year, "growth", state);
  const pension =
    course.stage === "retired"
      ? pensionBenefit(rules, year, prev.pension, wageIndex)
      : { basic: NOT_APPLICABLE, earningsRelated: NOT_APPLICABLE };

  // 配偶者の収入（ゲームの決まり）
  let spouseIncome: MoneyItem = NOT_APPLICABLE;
  if (family.married) {
    if (course.stage === "retired") {
      const rule = ruleForYear(rules, RULE_IDS.oldAgePension, year);
      spouseIncome =
        rule === undefined
          ? noDataItem(RULE_IDS.oldAgePension)
          : {
              amount: numberParam(rule, "basic_full_amount"),
              status: "ok",
              kind: rule.kind,
              basis: [`${rule.ruleId}@${rule.effectiveFrom}`, "ゲームの決まり"],
            };
    } else {
      const average = averageEarnings(ctx, "all", age, year, state);
      const { spouseEarningsRatio, spouseDeductionRate } = LIFE_PARAMS.household;
      spouseIncome =
        average === undefined
          ? noDataItem(LIFE_INDICATORS.wageIndex)
          : {
              amount: Math.round(
                totalPay(average.pay) * spouseEarningsRatio * (1 - spouseDeductionRate),
              ),
              status: "ok",
              kind: average.kind,
              basis: ["jp.annual_earnings_by_age_education", "ゲームの決まり"],
            };
    }
  }

  const deductions = [
    tax.incomeTax,
    tax.reconstructionSurtax,
    resident,
    social.welfarePension,
    social.healthInsurance,
    social.employmentInsurance,
  ];
  const takeHome = Math.round(
    totalPay(pay) -
      sumItems(deductions) +
      sumItems([pension.basic, pension.earningsRelated, spouseIncome]),
  );

  // 生活費
  const size = householdSize(family, year);
  const livingCost: MoneyItem =
    base === undefined
      ? noDataItem(LIFE_INDICATORS.householdConsumption)
      : {
          amount: Math.round(
            base.perEquivalentAdult *
              Math.sqrt(size) *
              (housing === "with_parents" && size === 1
                ? LIFE_PARAMS.household.withParentsCostShare
                : 1),
          ),
          status: "ok",
          kind: base.kind,
          basis: [
            LIFE_INDICATORS.householdConsumption,
            LIFE_INDICATORS.householdSize,
            LIFE_INDICATORS.cpi,
          ],
        };
  const extraCost =
    illness === "treat" && base !== undefined
      ? Math.round(base.perEquivalentAdult * LIFE_PARAMS.events.illnessTreatCostShare)
      : 0;
  const surplus = takeHome - livingCost.amount - extraCost;

  const items = [
    gross,
    tax.employmentIncomeDeduction,
    tax.basicDeduction,
    ...deductions,
    pension.basic,
    pension.earningsRelated,
    spouseIncome,
    livingCost,
  ];
  const missing = [
    ...new Set(
      items.filter((item) => item.status === "no_data").flatMap((item) => item.basis ?? []),
    ),
  ].sort();

  const money: YearMoney = {
    pay,
    gross,
    employmentIncomeDeduction: tax.employmentIncomeDeduction,
    basicDeduction: tax.basicDeduction,
    taxableIncome: tax.taxableIncome,
    incomeTax: tax.incomeTax,
    reconstructionSurtax: tax.reconstructionSurtax,
    residentTax: resident,
    welfarePension: social.welfarePension,
    healthInsurance: social.healthInsurance,
    employmentInsurance: social.employmentInsurance,
    pensionBasic: pension.basic,
    pensionEarningsRelated: pension.earningsRelated,
    spouseIncome,
    takeHome,
    livingCost,
    extraCost,
    surplus,
    spending: splitSurplus(surplus, allocation),
    missing,
  };
  const incomeRecord: PreviousYearIncome | null =
    totalPay(pay) > 0
      ? {
          year,
          gross: totalPay(pay),
          employmentIncomeDeduction: tax.employmentIncomeDeduction,
          socialInsurancePaid: socialPaid,
        }
      : null;
  return { money, incomeRecord, base, payShare };
}

/** その年の初めの仕事の力。働き始めた年は、学力を土台にした値から始める（ゲームの決まり）。 */
export function workSkillAtStart(prev: ProtagonistState, course: LifeCourse): number {
  const employed = course.stage === "working" || course.stage === "unemployed";
  const wasEmployed = prev.stage === "working" || prev.stage === "unemployed";
  if (!employed || wasEmployed) return prev.abilities.work;
  return Math.max(
    prev.abilities.work,
    prev.abilities.study * LIFE_PARAMS.growth.workStartFromStudy,
  );
}

/** 目標に向かって差の speed 割だけ近づける（1年の変化に上限）。 */
function approach(current: number, target: number, speed: number): number {
  const { maxAnnualChange } = LIFE_PARAMS.growth;
  return current + clamp((target - current) * speed, -maxAnnualChange, maxAnnualChange);
}

/** 努力から目標の点数（0〜100）。 */
function targetOf(effortValue: number, fullEffort: number): number {
  return 100 * Math.min(1, effortValue / fullEffort);
}

/**
 * 能力の更新（ゲームの決まり。params.ts の growth）。
 * 能力は毎年、努力に見合った水準（目標）に向かって近づく。病気は別に健康を下げる。
 */
function updateAbilities(
  prev: Abilities,
  workAtStart: number,
  course: LifeCourse,
  allocation: Allocation | null,
  money: YearMoney | null,
  base: LivingCostBase | undefined,
  position: Position,
  events: readonly FiredEvent[],
): Abilities {
  const g = LIFE_PARAMS.growth;
  const age = course.age ?? 0;
  if (course.stage === "child") {
    const studyGain = age >= g.childStudyFromAge ? g.childStudyPerYear : 0;
    return { ...prev, study: clamp(prev.study + studyGain, 0, 100) };
  }

  const moneyEffect = (category: LifeCategory): number =>
    money === null || base === undefined || base.perEquivalentAdult <= 0
      ? 0
      : Math.min(1, money.spending[category] / base.perEquivalentAdult);
  const e = (category: LifeCategory): number =>
    effort(allocation, category) + g.moneyWeight * moneyEffect(category);

  const student = course.stage === "high_school" || course.stage === "university";
  const study = approach(
    prev.study,
    targetOf(e("learning"), g.studyFullEffort),
    student ? g.studySpeedStudent : g.studySpeedAdult,
  );

  const employed = course.stage === "working" || course.stage === "unemployed";
  let work: number;
  if (employed) {
    work = approach(
      workAtStart,
      targetOf(e("work") + g.workFromLearning * e("learning"), g.workFullEffort),
      g.workSpeed,
    );
  } else if (student) {
    work = prev.work;
  } else {
    work = approach(prev.work, 0, g.workSpeedNotWorking);
  }

  const overwork =
    allocation === null
      ? 0
      : g.overworkPenalty *
        (Math.max(0, allocation.stamina.work / 100 - g.overworkStaminaThreshold) +
          Math.max(0, allocation.time.work / 100 - g.overworkTimeThreshold));
  const aging = Math.max(0, age - g.healthAgingFromAge) * g.healthAgingPerYear;
  const healthTarget =
    g.healthBase + g.healthRange * Math.min(1, e("health") / g.healthFullEffort) - aging - overwork;
  let health = approach(prev.health, healthTarget, g.healthSpeed);
  const illness = option(events, LIFE_EVENT_IDS.illness);
  if (illness !== undefined) {
    const ev = LIFE_PARAMS.events;
    health +=
      -ev.illnessHealthLoss +
      (illness === "treat" ? ev.illnessTreatRecovery : ev.illnessRestRecovery);
  }

  const influence = approach(
    prev.influence,
    targetOf(e("community"), g.influenceFullEffort) + g.influencePositionBonus[position],
    g.influenceSpeed,
  );

  return {
    health: clamp(health, g.minHealth, 100),
    study: clamp(study, 0, 100),
    work: clamp(work, 0, 100),
    influence: clamp(influence, 0, 100),
  };
}

function updatePosition(
  prev: Position,
  year: number,
  ctx: SimulationContext,
  influence: number,
  events: readonly FiredEvent[],
): Position {
  if (prev === "resident" && option(events, LIFE_EVENT_IDS.neighborhoodRole) === "accept") {
    return "neighborhood_officer";
  }
  if (prev === "neighborhood_officer" && option(events, LIFE_EVENT_IDS.councilElection) === "run") {
    const won = outcomeChance(
      ctx,
      year,
      LIFE_EVENT_IDS.councilElection,
      councilWinProbability(influence),
    );
    return won ? "city_councilor" : prev;
  }
  return prev;
}

/** 年金の加入記録を1年分足す。 */
function updatePensionRecord(
  prev: PensionRecord,
  year: number,
  age: number,
  pay: Pay,
  payShare: number,
  wageIndex: number | undefined,
): PensionRecord {
  const s = LIFE_PARAMS.stages;
  const basicMonths =
    prev.basicMonths + (age >= s.basicPensionFromAge && age < s.basicPensionUntilAge ? 12 : 0);
  if (totalPay(pay) <= 0 || wageIndex === undefined || wageIndex <= 0)
    return { ...prev, basicMonths };
  const months = Math.round(12 * Math.min(1, payShare));
  if (year < 2003) {
    return {
      ...prev,
      basicMonths,
      monthsBefore2003: prev.monthsBefore2003 + months,
      indexedPayBefore2003: prev.indexedPayBefore2003 + pay.scheduled / wageIndex,
    };
  }
  return {
    ...prev,
    basicMonths,
    monthsFrom2003: prev.monthsFrom2003 + months,
    indexedPayFrom2003: prev.indexedPayFrom2003 + totalPay(pay) / wageIndex,
  };
}

/**
 * 手順6：主人公の状態を更新する（収入、資産、健康、家族、立場、影響力）。
 * 学生の間はお金の出入りを計算しない（親が負担する簡略化）。
 */
export function updateProtagonist(
  state: GameState,
  year: number,
  course: LifeCourse,
  allocation: Allocation | null,
  events: readonly FiredEvent[],
  ctx: SimulationContext,
): GameState {
  const prev = state.protagonist;
  if (course.stage === "unborn") {
    return { ...state, protagonist: { ...prev, allocation: null } };
  }

  const family = updateFamily(prev.family, year, events);
  const housing = updateHousing(prev.housing, course, family, allocation);
  const earns =
    course.stage === "working" || course.stage === "unemployed" || course.stage === "retired";
  const moneyResult = earns
    ? computeMoney(state, year, ctx, course, family, housing, allocation, events)
    : undefined;
  const money = moneyResult?.money ?? null;
  const abilities = updateAbilities(
    prev.abilities,
    workSkillAtStart(prev, course),
    course,
    allocation,
    money,
    moneyResult?.base,
    prev.position,
    events,
  );
  const position = updatePosition(prev.position, year, ctx, abilities.influence, events);
  const wageIndex = indicatorAt(ctx, LIFE_INDICATORS.wageIndex, year, "growth", state)?.value;
  const pension = updatePensionRecord(
    prev.pension,
    year,
    course.age ?? 0,
    money?.pay ?? { scheduled: 0, bonus: 0 },
    moneyResult?.payShare ?? 0,
    wageIndex,
  );

  const surplus = money?.surplus ?? 0;
  const protagonist: ProtagonistState = {
    ...prev,
    allocation,
    age: course.age,
    stage: course.stage,
    path: course.path,
    education: course.education,
    abilities,
    family,
    housing,
    position,
    savings: prev.savings + (money?.spending.finance ?? 0) + Math.min(0, surplus),
    housingFund: prev.housingFund + (money?.spending.housing ?? 0),
    pension,
    incomeRecord: moneyResult?.incomeRecord ?? null,
    money,
  };
  return { ...state, protagonist };
}
