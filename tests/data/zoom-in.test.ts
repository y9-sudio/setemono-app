/**
 * 実データでズームイン（P5）を確かめる。P5 の完了条件：
 * 年代の違う2時点で、同じ条件の住宅購入の結果が制度の違いを反映して変わる。
 * - 1995年と2015年に、宝塚市で同じ家を同じ条件で買うと、値段・金利・住宅ローン控除（期間・上限）が変わる
 * - 住宅ローン控除の控除額が、出典の制度から手で計算した値と一致する
 * - 通しのシミュレーションで、就職の応募と住宅購入ができ、返済・控除が年ごとに計算される
 */
import {
  createInitialState,
  deductionForYear,
  indexRules,
  planDeduction,
  quoteHousePurchase,
  runSimulation,
  type DeductionPlanInput,
  type GameState,
  type SimulationContext,
  type WorldData,
  type YearRecord,
} from "@toki/engine";
import type { HousePurchase, InitialConditions } from "@toki/schema";
import { describe, expect, it } from "vitest";
import {
  loadEventCards,
  loadIndicators,
  loadPlaceTables,
  loadRules,
  loadTables,
} from "../support/load-data";

const data: WorldData = {
  version: "zoom-in-test",
  eventCards: loadEventCards(),
  indicators: loadIndicators(),
  rules: loadRules(),
  tables: loadTables(),
  placeTables: loadPlaceTables(),
};
const rules = indexRules(data.rules ?? []);

const initial: InitialConditions = {
  mode: "historical",
  futureScenario: "standard",
  birthYear: 1960,
  homePlace: "JP-28214",
  startYear: 1960,
  endYear: 2060,
};
const ctx: SimulationContext = { initial, seed: 1, data, lifeEventRules: [] };

const MAN = 10_000;

/** year 年の初めに、働いていて前の年に給与のある主人公（家の見積もり用）。 */
function buyerState(year: number, lastYearGross: number, savings: number): GameState {
  const state = createInitialState({ ...initial, startYear: year });
  return {
    ...state,
    protagonist: {
      ...state.protagonist,
      age: year - 1 - initial.birthYear,
      stage: "working",
      savings,
      incomeRecord: {
        year: year - 1,
        gross: lastYearGross,
        employmentIncomeDeduction: { amount: 0, status: "ok", kind: "fact" },
        socialInsurancePaid: 0,
      },
    },
  };
}

const SAME_HOUSE: HousePurchase = {
  place: "JP-28214",
  landArea: 165,
  floorArea: 100,
  structure: "wood",
  houseType: "general",
  downPayment: 1000 * MAN,
  loanProduct: "public_fixed",
  loanYears: 35,
};

function valueOf(id: string, year: number): number {
  const point = data.indicators
    ?.find((series) => series.id === id)
    ?.points.find((p) => p.year === year);
  if (point === undefined) throw new Error(`${id} ${year}年の値がありません`);
  return point.value;
}

describe("P5 の完了条件：同じ家を1995年と2015年に買う", () => {
  const q1995 = quoteHousePurchase(ctx, buyerState(1995, 1000 * MAN, 2000 * MAN), 1995, SAME_HOUSE);
  const q2015 = quoteHousePurchase(ctx, buyerState(2015, 1000 * MAN, 2000 * MAN), 2015, SAME_HOUSE);

  it("どちらも買える（データがそろっている）", () => {
    expect(q1995.problems).toStrictEqual([]);
    expect(q2015.problems).toStrictEqual([]);
    expect(q1995.price?.kind).toBe("fact");
    expect(q2015.price?.kind).toBe("fact");
    expect(q1995.price?.placeName).toBe("宝塚市");
  });

  it("金利はその年の7月1日の旧公庫の基準金利（データの値そのまま）", () => {
    expect(q1995.rate?.value).toBe(valueOf("jp.housing_finance_agency_base_rate", 1995));
    expect(q2015.rate?.value).toBe(valueOf("jp.housing_finance_agency_base_rate", 2015));
    expect(q1995.rate?.value).not.toBe(q2015.rate?.value);
  });

  it("値段は、その年の宝塚市の地価と兵庫県の建築単価で変わる", () => {
    expect(q1995.price?.total).not.toBe(q2015.price?.total);
    expect(q1995.price?.land).toBe(Math.round((q1995.price?.landPerM2.value ?? 0) * 165));
  });

  it("住宅ローン控除は住み始めた年の制度：1995年は6年・上限3000万円、2015年は10年・上限4000万円", () => {
    expect(q1995.deduction).toMatchObject({ ruleFrom: "1995-01-01", years: 6, eligible: true });
    expect(q1995.deduction?.balanceCap).toBe(3000 * MAN);
    expect(q2015.deduction).toMatchObject({ ruleFrom: "2014-04-01", years: 10, eligible: true });
    expect(q2015.deduction?.balanceCap).toBe(4000 * MAN);
    expect(q1995.deductionByYear).toHaveLength(6);
    expect(q2015.deductionByYear).toHaveLength(10);
    expect(q1995.estimatedDeduction).not.toBe(q2015.estimatedDeduction);
  });

  it("総返済額・利息も金利の違いで変わる", () => {
    expect(q1995.totalInterest).not.toBe(q2015.totalInterest);
    expect(q1995.totalPayment).toBeGreaterThan(q1995.loanAmount);
  });
});

describe("住宅ローン控除の控除額（出典の制度から手で計算した値）", () => {
  const base: DeductionPlanInput = {
    houseType: "general",
    floorArea: 100,
    landPrice: 2000 * MAN,
    buildingPrice: 2200 * MAN,
    publicLoan: false,
    age: 35,
    married: true,
    hasYoungChild: false,
  };
  const plan = (year: number, input: Partial<DeductionPlanInput> = {}) => {
    const p = planDeduction(rules, year, { ...base, ...input });
    if (p === undefined) throw new Error(`${year}年の制度がありません`);
    return p;
  };

  it("1993年：当初2年は 1,000万円以下×1.5%＋1,000万〜2,000万円×1%＋2,000万〜3,000万円×0.5%", () => {
    // 2,500万円 → 15万＋10万＋2.5万 ＝ 27.5万円。3年目からは 20万＋2.5万 ＝ 22.5万円
    expect(deductionForYear(rules, plan(1993), 1, 2500 * MAN, 0).item.amount).toBe(275_000);
    expect(deductionForYear(rules, plan(1993), 3, 2500 * MAN, 0).item.amount).toBe(225_000);
    // 残高の上限は3,000万円（最大30万円）
    expect(deductionForYear(rules, plan(1993), 2, 4000 * MAN, 0).item.amount).toBe(300_000);
    expect(deductionForYear(rules, plan(1993), 7, 2500 * MAN, 0).reason).toBe(
      "控除の期間が終わった",
    );
  });

  it("1997年：1〜3年目は 残高×0.5%＋20万円（2,000万円超）、4〜6年目は ×0.5%＋10万円", () => {
    expect(deductionForYear(rules, plan(1997), 1, 2500 * MAN, 0).item.amount).toBe(325_000);
    expect(deductionForYear(rules, plan(1997), 4, 2500 * MAN, 0).item.amount).toBe(225_000);
    expect(deductionForYear(rules, plan(1997), 1, 800 * MAN, 0).item.amount).toBe(160_000);
  });

  it("1999年：15年（1〜6年目 1%、7〜11年目 0.75%、12〜15年目 0.5%）、上限5,000万円", () => {
    const p = plan(1999);
    expect(p.years).toBe(15);
    expect(deductionForYear(rules, p, 6, 6000 * MAN, 0).item.amount).toBe(500_000);
    expect(deductionForYear(rules, p, 7, 4000 * MAN, 0).item.amount).toBe(300_000);
    expect(deductionForYear(rules, p, 15, 2000 * MAN, 0).item.amount).toBe(100_000);
  });

  it("2010年：認定住宅は 1.2%・上限5,000万円（最大60万円）、住民税への繰り越しは 5%・9.75万円まで", () => {
    const certified = plan(2010, { houseType: "certified" });
    const y = deductionForYear(rules, certified, 1, 6000 * MAN, 0);
    expect(y.item.amount).toBe(600_000);
    expect(y.residentRate).toBe(0.05);
    expect(y.residentCap).toBe(97_500);
    // ZEH の区分はまだないので、一般の住宅と同じ
    expect(plan(2010, { houseType: "zeh" }).balanceCap).toBe(5000 * MAN);
  });

  it("2020年：13年。11〜13年目は（対価の額－消費税額）×2%÷3 との少ないほう", () => {
    const p = plan(2020);
    expect(p.years).toBe(13);
    // 対価の額から消費税額を除く：2,000万 ＋ 2,200万 ÷ 1.1 ＝ 4,000万円
    expect(p.priceExcludingTax).toBe(4000 * MAN);
    // 11年目：残高 3,500万円 × 1% ＝ 35万円 と 4,000万円 × 2% ÷ 3 ＝ 26.67万円 の少ないほう
    expect(deductionForYear(rules, p, 11, 3500 * MAN, 0).item.amount).toBe(266_666);
    expect(deductionForYear(rules, p, 10, 3500 * MAN, 0).item.amount).toBe(350_000);
  });

  it("2024年：その他の住宅は0円、子育て世帯・若者夫婦世帯は認定住宅の上限が5,000万円", () => {
    expect(plan(2024)).toMatchObject({ eligible: false, balanceCap: 0 });
    expect(plan(2024, { houseType: "certified", age: 45 }).balanceCap).toBe(4500 * MAN);
    expect(plan(2024, { houseType: "certified", age: 35 }).balanceCap).toBe(5000 * MAN);
    expect(plan(2024, { houseType: "zeh", age: 45, hasYoungChild: true }).balanceCap).toBe(
      4500 * MAN,
    );
    expect(
      deductionForYear(rules, plan(2024, { houseType: "zeh" }), 1, 3000 * MAN, 0).item.amount,
    ).toBe(210_000);
  });

  it("所得の要件・床面積の要件", () => {
    expect(deductionForYear(rules, plan(2023), 1, 3000 * MAN, 2100 * MAN).reason).toBe(
      "合計所得金額が所得の要件を超えた",
    );
    expect(plan(1995, { floorArea: 45 }).eligible).toBe(false);
    expect(plan(1995, { floorArea: 250 }).eligible).toBe(false);
    expect(plan(2005, { floorArea: 250 }).eligible).toBe(true);
  });
});

describe("通しのシミュレーション：就職の応募と住宅購入", () => {
  function run(choices: Parameters<typeof runSimulation>[0]["choices"]): YearRecord[] {
    return runSimulation({ initial, seed: 7, choices }, data, { lifeEventRules: [] });
  }
  const at = (records: readonly YearRecord[], year: number): YearRecord => {
    const record = records.find((r) => r.year === year);
    if (record === undefined) throw new Error(`${year}年の記録がありません`);
    return record;
  };

  const base = run([]);
  const before = at(base, 2020).state;
  const funds = before.protagonist.housingFund + Math.max(0, before.protagonist.savings);
  const house: HousePurchase = {
    ...SAME_HOUSE,
    landArea: 120,
    floorArea: 90,
    downPayment: Math.floor(funds / 2),
    loanYears: 20,
  };
  // 所得税は給与所得控除の表のある2020年分から計算できる（P4。data/TODO.md）ので、控除が効く2021年に買う
  const quote = quoteHousePurchase({ ...ctx, seed: 7 }, before, 2021, house);

  it("61歳の主人公は2021年に家を買える（見積もりに問題がない）", () => {
    expect(quote.problems).toStrictEqual([]);
  });

  const records = run([
    { year: 1990, jobApplication: { firmSize: "large", employment: "regular" } },
    { year: 2021, housePurchase: house },
  ]);

  it("就職の応募の結果が記録される（確率は5〜95%）", () => {
    const result = at(records, 1990).state.protagonist.jobApplication;
    expect(result?.probability).toBeGreaterThanOrEqual(0.05);
    expect(result?.probability).toBeLessThanOrEqual(0.95);
    expect(result?.openingsRatio?.value).toBe(valueOf("jp.job_openings_ratio", 1990));
  });

  it("家を買った年から持ち家になり、ローンを返し、残高が減っていく", () => {
    const p2021 = at(records, 2021).state.protagonist;
    const p2022 = at(records, 2022).state.protagonist;
    expect(p2021.housing).toBe("own");
    expect(p2021.home?.purchaseYear).toBe(2021);
    expect(p2021.money?.loanRepayment.amount).toBeGreaterThan(0);
    expect(p2021.loan?.balance).toBeLessThan(quote.loanAmount);
    expect(p2022.loan?.balance).toBeLessThan(p2021.loan?.balance ?? 0);
    // 固定金利は買った年の金利のまま（旧公庫の基準金利は2019年まで。2021年は直近10年の平均のシナリオ）
    expect(p2022.money?.loanRate?.value).toBe(p2021.money?.loanRate?.value);
    expect(p2021.money?.loanRate?.kind).toBe("scenario");
  });

  it("住宅ローン控除で所得税が減る（2021年の制度：10年、1%）", () => {
    const p2021 = at(records, 2021).state.protagonist;
    expect(p2021.home?.deduction?.ruleFrom).toBe("2021-01-01");
    expect(p2021.money?.housingLoanDeduction.status).toBe("ok");
    expect(p2021.money?.housingLoanDeduction.amount).toBe(
      Math.floor(Math.min(p2021.loan?.balance ?? 0, 4000 * MAN) * 0.01),
    );
    expect(p2021.money?.housingLoanTaxCredit).toBeGreaterThan(0);
    // 65歳で引退して給与がなくなると、所得税から引けない
    expect(at(records, 2026).state.protagonist.money?.housingLoanTaxCredit).toBe(0);
    expect(at(records, 2031).state.protagonist.money?.housingLoanDeduction.status).toBe(
      "not_applicable",
    );
  });

  it("同じ入力なら同じ結果（ルール3）", () => {
    const again = run([
      { year: 1990, jobApplication: { firmSize: "large", employment: "regular" } },
      { year: 2021, housePurchase: house },
    ]);
    expect(JSON.stringify(again.map((r) => r.state))).toBe(
      JSON.stringify(records.map((r) => r.state)),
    );
  });
});
