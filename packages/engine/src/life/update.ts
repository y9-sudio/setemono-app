import {
  LIFE_CATEGORIES,
  type Allocation,
  type BusinessMove,
  type HousePurchase,
  type JobApplication,
  type LifeCategory,
  type TownAction,
} from "@toki/schema";
import { SimulationInputError, type SimulationContext } from "../core/context";
import type { FiredEvent } from "../core/interrupts";
import type { GameState } from "../core/state";
import { ruleForYear, numberParam } from "../rules/lookup";
import { rulesOf } from "./rules-index";
import { deductionForYear } from "../rules/housing-loan-deduction";
import {
  employmentIncomeDeduction,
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
import { canTakeTownAction } from "../region/influence";
import { quoteBusinessMove } from "./business";
import {
  councilWinProbability,
  effort,
  isMayorTermEnd,
  LIFE_EVENT_IDS,
  mayorWinProbability,
} from "./events";
import { LIFE_PARAMS } from "./params";
import type {
  Abilities,
  Business,
  CategoryAmounts,
  Family,
  HousingStatus,
  Position,
  ProtagonistState,
  YearMoney,
} from "./types";
import { loanYear, purchaseHouse, type HomeLoan, type OwnedHome } from "./housing";
import {
  EMPLOYMENT_EARNINGS_TABLE_ID,
  INDUSTRY_EARNINGS_TABLE_ID,
  jobPayFactor,
  resolveJobApplication,
  type JobPosition,
} from "./jobs";
import { averageEarnings, skillFactor, wageEducationOf } from "./wages";

export { rulesOf };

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
  home: OwnedHome | null,
): HousingStatus {
  if (home !== null) return "own";
  if (prev === "rent" || prev === "own") return prev;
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
  /** 返済した後のローン */
  readonly loan: HomeLoan | null;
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
  job: JobPosition | null,
  home: OwnedHome | null,
  loan: HomeLoan | null,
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
    const average = averageEarnings(ctx, wageEducationOf(course.education), age, year, state);
    const jobFactor = jobPayFactor(ctx, job, age);
    if (average === undefined || jobFactor === undefined) {
      gross = noDataItem(
        average === undefined ? LIFE_INDICATORS.wageIndex : EMPLOYMENT_EARNINGS_TABLE_ID,
      );
      payShare = 0;
    } else {
      const factor = skillFactor(workSkillAtStart(prev, course)) * payShare;
      pay = {
        scheduled: Math.round(average.pay.scheduled * factor * jobFactor.scheduled),
        bonus: Math.round(average.pay.bonus * factor * jobFactor.bonus),
      };
      gross = {
        amount: totalPay(pay),
        status: "ok",
        kind: average.kind,
        basis: [
          "jp.annual_earnings_by_age_education",
          LIFE_INDICATORS.wageIndex,
          ...(job === null ? [] : [EMPLOYMENT_EARNINGS_TABLE_ID]),
          ...(job?.industry === undefined ? [] : [INDUSTRY_EARNINGS_TABLE_ID]),
        ],
      };
    }
  }

  const social = socialInsurance(rules, year, pay, ctx.initial.homePlace);
  const socialPaid = sumItems([
    social.welfarePension,
    social.healthInsurance,
    social.employmentInsurance,
  ]);
  // 住宅ローンの返済と、住宅ローン控除（住み始めた年の制度）
  const repaid = loan === null ? undefined : loanYear(ctx, loan, year, state);
  const empDeduction = employmentIncomeDeduction(rules, year, totalPay(pay));
  const totalIncome = totalPay(pay) - (empDeduction.status === "ok" ? empDeduction.amount : 0);
  const deduction =
    home?.deduction != null && repaid !== undefined
      ? deductionForYear(
          rules,
          home.deduction,
          year - home.purchaseYear + 1,
          repaid.endBalance,
          totalIncome,
        )
      : undefined;
  const deductionItem = deduction?.item ?? NOT_APPLICABLE;
  const tax = incomeTax(
    rules,
    year,
    totalPay(pay),
    socialPaid,
    deductionItem.status === "ok" ? deductionItem.amount : 0,
  );
  // 所得税から引ききれない額は、翌年の住民税から引く（制度にあるときだけ）
  const leftover = deductionItem.status === "ok" ? deductionItem.amount - tax.creditApplied : 0;
  const nextResidentCredit =
    deduction !== undefined && deduction.residentRate > 0 && tax.taxableIncome !== null
      ? Math.min(
          leftover,
          Math.floor(deduction.residentRate * tax.taxableIncome),
          deduction.residentCap,
        )
      : 0;
  const resident = residentTax(rules, year, prev.incomeRecord);
  const residentWithoutCredit =
    prev.incomeRecord?.housingLoanResidentCredit === undefined
      ? resident
      : residentTax(rules, year, { ...prev.incomeRecord, housingLoanResidentCredit: 0 });
  const residentCreditApplied = Math.max(0, residentWithoutCredit.amount - resident.amount);

  // 年金（引退後）
  const wageIndex = indicatorAt(ctx, LIFE_INDICATORS.wageIndex, year, "growth", state);
  const pension =
    course.stage === "retired"
      ? pensionBenefit(rules, year, prev.pension, wageIndex, prev.birthYear)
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
          basis: base.basis,
        };
  const extraCost =
    illness === "treat" && base !== undefined
      ? Math.round(base.perEquivalentAdult * LIFE_PARAMS.events.illnessTreatCostShare)
      : 0;
  const loanRepayment: MoneyItem = repaid?.repayment ?? NOT_APPLICABLE;
  const surplus =
    takeHome -
    livingCost.amount -
    extraCost -
    (loanRepayment.status === "ok" ? loanRepayment.amount : 0);

  const items = [
    gross,
    tax.employmentIncomeDeduction,
    tax.basicDeduction,
    ...deductions,
    pension.basic,
    pension.earningsRelated,
    spouseIncome,
    livingCost,
    loanRepayment,
    deductionItem,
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
    housingLoanDeduction: deductionItem,
    housingLoanTaxCredit: tax.creditApplied,
    housingLoanResidentCredit: residentCreditApplied,
    loanRepayment,
    loanInterest: repaid?.interest ?? 0,
    loanRate: repaid?.rate ?? null,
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
          ...(nextResidentCredit > 0 ? { housingLoanResidentCredit: nextResidentCredit } : {}),
        }
      : null;
  return { money, incomeRecord, base, payShare, loan: repaid === undefined ? loan : repaid.loan };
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
  mayorSince: number | null,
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
  if (prev === "city_councilor" && option(events, LIFE_EVENT_IDS.mayorElection) === "run") {
    const chance = mayorWinProbability(influence, false);
    return outcomeChance(ctx, year, LIFE_EVENT_IDS.mayorElection, chance) ? "mayor" : prev;
  }
  if (prev === "mayor" && isMayorTermEnd(mayorSince, year)) {
    // 任期の終わり。立候補して当選すれば続く。やめる・負ける・年齢の上限を過ぎると住民に戻る
    const runs = option(events, LIFE_EVENT_IDS.mayorReelection) === "run";
    const chance = mayorWinProbability(influence, true);
    return runs && outcomeChance(ctx, year, LIFE_EVENT_IDS.mayorReelection, chance)
      ? prev
      : "resident";
  }
  return prev;
}

/** 商売の立場と、その年に払った費用。失業の節目が来た・就職した・引退した年は廃業する。 */
function updateBusiness(
  state: GameState,
  year: number,
  ctx: SimulationContext,
  course: LifeCourse,
  move: BusinessMove | undefined,
  hired: boolean,
): { readonly business: Business | null; readonly cost: number } {
  const kept = course.stage === "working" && !hired ? state.protagonist.business : null;
  if (move === undefined) return { business: kept, cost: 0 };
  const quote = quoteBusinessMove(ctx, state, year, move, course.stage);
  if (quote.problems.length > 0) {
    throw new SimulationInputError(
      `${year}年の商売の動きはできません：${quote.problems.join("、")}`,
    );
  }
  return {
    business: quote.type === null ? null : { type: quote.type, since: year },
    cost: quote.cost ?? 0,
  };
}

/** その年の街への働きかけ。選び直さなければ続き、立場が変わってできなくなったらやめる。 */
function updateTownAction(
  prev: ProtagonistState,
  chosen: TownAction | undefined,
  place: string,
): TownAction {
  const action = chosen ?? prev.townAction;
  return canTakeTownAction(prev, action, place) ? action : "none";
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
  // 国民年金の保険料の納付は1961年4月から（それより前の年は数えない）
  const monthsThisYear =
    year < s.basicPensionStartYear
      ? 0
      : year === s.basicPensionStartYear
        ? s.basicPensionStartYearMonths
        : 12;
  const basicMonths =
    prev.basicMonths +
    (age >= s.basicPensionFromAge && age < s.basicPensionUntilAge ? monthsThisYear : 0);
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
 * 亡くなった次の年からの主人公。立場・商売・働きかけは終わり、街のずれは史実（推計）に少しずつ戻る
 * （region/influence.ts）。家族・住まい・残したお金は、人生のまとめのためにそのまま残す。
 */
function afterDeath(prev: ProtagonistState): ProtagonistState {
  return {
    ...prev,
    age: null,
    stage: "deceased",
    allocation: null,
    position: "resident",
    mayorSince: null,
    business: null,
    townAction: "none",
    job: null,
    jobApplication: null,
    incomeRecord: null,
    money: null,
  };
}

/** その年のズームインで決めたこと（選択の履歴から）。 */
export interface ZoomInChoices {
  readonly housePurchase?: HousePurchase;
  readonly jobApplication?: JobApplication;
  readonly townAction?: TownAction;
  readonly businessMove?: BusinessMove;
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
  zoom: ZoomInChoices = {},
): GameState {
  const prev = state.protagonist;
  if (course.stage === "unborn") {
    return { ...state, protagonist: { ...prev, allocation: null } };
  }
  if (course.stage === "deceased") {
    return { ...state, protagonist: afterDeath(prev) };
  }

  // 就職のズームイン：失業したら勤め先はなくなり、応募して採用されたらその年から新しい勤め先
  let job = firedEvent(events, LIFE_EVENT_IDS.jobLoss) === undefined ? prev.job : null;
  if (course.stage === "retired") job = null;
  const jobApplication =
    zoom.jobApplication === undefined
      ? null
      : resolveJobApplication(
          ctx,
          year,
          zoom.jobApplication,
          workSkillAtStart(prev, course),
          state,
        );
  if (jobApplication?.hired === true) job = { ...jobApplication.application, since: year };

  // 商売の道（D8）：費用は貯金から出す。商売をしている間は、勤め先のない「統計の平均の年収」とする
  const { business, cost: businessCost } = updateBusiness(
    state,
    year,
    ctx,
    course,
    zoom.businessMove,
    jobApplication?.hired === true,
  );
  if (business !== null) job = null;

  // 住宅購入のズームイン：その年の初めに買い、その年から住んで返す
  const bought =
    zoom.housePurchase === undefined
      ? undefined
      : purchaseHouse(ctx, state, year, zoom.housePurchase);
  const home = bought?.home ?? prev.home;
  const startLoan = bought === undefined ? prev.loan : bought.loan;
  const startFund = bought?.housingFund ?? prev.housingFund;
  const startSavings = (bought?.savings ?? prev.savings) - businessCost;

  const family = updateFamily(prev.family, year, events);
  const housing = updateHousing(prev.housing, course, family, allocation, home);
  const earns =
    course.stage === "working" || course.stage === "unemployed" || course.stage === "retired";
  const moneyResult = earns
    ? computeMoney(
        state,
        year,
        ctx,
        course,
        family,
        housing,
        allocation,
        events,
        job,
        home,
        startLoan,
      )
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
  const position = updatePosition(
    prev.position,
    year,
    ctx,
    abilities.influence,
    events,
    prev.mayorSince,
  );
  const mayorSince = position === "mayor" ? (prev.mayorSince ?? year) : null;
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
    deathYear: firedEvent(events, LIFE_EVENT_IDS.death) === undefined ? null : year,
    stage: course.stage,
    path: course.path,
    education: course.education,
    abilities,
    family,
    housing,
    position,
    mayorSince,
    business,
    townAction: updateTownAction(prev, zoom.townAction, ctx.initial.homePlace),
    savings: startSavings + (money?.spending.finance ?? 0) + Math.min(0, surplus),
    housingFund: startFund + (money?.spending.housing ?? 0),
    home,
    loan: moneyResult === undefined ? startLoan : moneyResult.loan,
    job,
    jobApplication,
    pension,
    incomeRecord: moneyResult?.incomeRecord ?? null,
    money,
  };
  return { ...state, protagonist };
}
