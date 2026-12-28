/**
 * engine の単体テスト用のデータ。実在の出来事を表すものではない（架空のテスト用データ）。
 * パッケージの公開 API（index.ts）からは出さない。
 */
import type {
  Allocation,
  CategoryShares,
  CrossSectionTable,
  EventCard,
  IndicatorSeries,
  InitialConditions,
  InstitutionRuleTable,
} from "@toki/schema";
import type { SimulationContext, WorldData } from "./core/context";

export function testInitial(overrides: Partial<InitialConditions> = {}): InitialConditions {
  return {
    mode: "historical",
    futureScenario: "standard",
    birthYear: 1970,
    homePlace: "JP-28214",
    startYear: 1960,
    endYear: 2060,
    ...overrides,
  };
}

export function testCard(overrides: Partial<EventCard> = {}): EventCard {
  return {
    id: "test-event",
    date: "1995",
    layer: "local",
    place: "JP-28214",
    kind: "fact",
    title: "テスト用の架空の出来事",
    summary: "エンジンの単体テストのための架空のデータ。",
    effects: [],
    sources: [
      {
        sourceId: "test-source",
        accessedOn: "2026-12-04",
      },
    ],
    status: "ok",
    ...overrides,
  };
}

export function testContext(overrides: Partial<SimulationContext> = {}): SimulationContext {
  return {
    initial: testInitial(),
    seed: 1,
    data: { version: "test", eventCards: [] },
    lifeEventRules: [],
    ...overrides,
  };
}

function allIn(category: keyof CategoryShares): CategoryShares {
  return {
    housing: 0,
    learning: 0,
    work: 0,
    family: 0,
    finance: 0,
    health: 0,
    community: 0,
    [category]: 100,
  };
}

export function testAllocation(category: keyof CategoryShares = "work"): Allocation {
  return { time: allIn(category), money: allIn("finance"), stamina: allIn("health") };
}

const TEST_SOURCE = [{ sourceId: "test-source", accessedOn: "2026-12-06" }];

type RuleVersionInput = {
  from: string;
  until?: string;
  params: InstitutionRuleTable["versions"][number]["params"];
};

function testRule(
  id: string,
  units: Record<string, string>,
  versions: RuleVersionInput[],
): InstitutionRuleTable {
  return {
    id,
    place: id.startsWith("jp-28.") ? "JP-28" : "JP",
    category: "other",
    title: `テスト用の架空の制度（${id}）`,
    paramUnits: units,
    versions: versions.map((v) => ({
      effectiveFrom: v.from,
      ...(v.until === undefined ? {} : { effectiveUntil: v.until }),
      params: v.params,
      sources: TEST_SOURCE,
    })),
  };
}

/**
 * テスト用の架空の制度一式（値は計算を確かめやすいように選んだもので、実在の制度の値ではない）。
 * 年の範囲は、制度データのない年の扱いを確かめられるように、わざと欠けを作っている。
 */
export function testRules(): InstitutionRuleTable[] {
  return [
    testRule(
      "jp.welfare_pension_insurance",
      { rate: "割合", employee_share: "割合", bonus_included: "真偽" },
      [
        { from: "1960-01-01", params: { rate: 0.1, employee_share: 0.5, bonus_included: false } },
        { from: "2003-04-01", params: { rate: 0.18, employee_share: 0.5, bonus_included: true } },
      ],
    ),
    testRule("jp-28.health_insurance", { rate: "割合", employee_share: "割合" }, [
      { from: "2012-03-01", params: { rate: 0.1, employee_share: 0.5 } },
    ]),
    testRule("jp.employment_insurance", { worker_rate: "割合" }, [
      { from: "2015-04-01", params: { worker_rate: 0.005 } },
    ]),
    testRule("jp.employment_income_deduction", { deduction: "円/年" }, [
      {
        from: "2020-01-01",
        params: {
          deduction: [
            { upTo: 1_625_000, rate: 0, amount: 550_000 },
            { upTo: 1_800_000, rate: 0.4, amount: -100_000 },
            { upTo: 3_600_000, rate: 0.3, amount: 80_000 },
            { upTo: 6_600_000, rate: 0.2, amount: 440_000 },
            { upTo: 8_500_000, rate: 0.1, amount: 1_100_000 },
            { upTo: null, rate: 0, amount: 1_950_000 },
          ],
        },
      },
    ]),
    testRule("jp.basic_deduction", { deduction: "円/年" }, [
      {
        from: "2020-01-01",
        params: {
          deduction: [
            { upTo: 24_000_000, rate: 0, amount: 480_000 },
            { upTo: null, rate: 0, amount: 0 },
          ],
        },
      },
    ]),
    testRule("jp.income_tax", { brackets: "割合" }, [
      {
        from: "2007-01-01",
        params: {
          brackets: [
            { upTo: 1_950_000, rate: 0.05 },
            { upTo: 3_300_000, rate: 0.1 },
            { upTo: 6_950_000, rate: 0.2 },
            { upTo: null, rate: 0.3 },
          ],
        },
      },
    ]),
    testRule("jp.reconstruction_surtax", { rate: "割合" }, [
      { from: "2013-01-01", params: { rate: 0.021 } },
    ]),
    testRule("jp.resident_tax", { income_rate: "割合" }, [
      { from: "2007-04-01", params: { income_rate: 0.1 } },
    ]),
    testRule("jp.resident_tax_basic_deduction", { amount: "円/年" }, [
      { from: "2022-04-01", params: { amount: 430_000 } },
    ]),
    testRule(
      "jp.old_age_pension",
      { basic_full_amount: "円/年", accrual_rates_before_2000_reform: "真偽" },
      [
        {
          from: "1995-04-01",
          until: "1996-04-01",
          params: { basic_full_amount: 700_000, accrual_rates_before_2000_reform: true },
        },
        {
          from: "2026-04-01",
          params: { basic_full_amount: 800_000, accrual_rates_before_2000_reform: false },
        },
      ],
    ),
    testRule(
      "jp.old_age_pension_birth_cohort",
      {
        basic_full_months: "月",
        accrual_rate_before_2003_04_old: "割合",
        accrual_rate_before_2003_04: "割合",
        accrual_rate_from_2003_04: "割合",
      },
      [
        {
          from: "1930-04-02",
          params: {
            basic_full_months: 360,
            accrual_rate_before_2003_04_old: 0.01,
            accrual_rate_before_2003_04: 0.009,
            accrual_rate_from_2003_04: 0.006,
          },
        },
        {
          from: "1946-04-02",
          params: {
            basic_full_months: 480,
            accrual_rate_before_2003_04_old: 0.0075,
            accrual_rate_before_2003_04: 0.007,
            accrual_rate_from_2003_04: 0.005,
          },
        },
      ],
    ),
  ];
}

function testSeries(
  id: string,
  from: number,
  to: number,
  value: (year: number) => number,
): IndicatorSeries {
  const points = [];
  for (let year = from; year <= to; year += 1)
    points.push({ year, value: value(year), kind: "fact" as const });
  return {
    id,
    place: "JP",
    title: `テスト用の架空の指標（${id}）`,
    unit: "テスト単位",
    period: "calendar_year",
    aggregation: "annual_average",
    priceBasis: { kind: "not_applicable" },
    points,
    sources: TEST_SOURCE,
  };
}

/** テスト用の架空の指標（賃金指数は2025年に100で、1年に2%ずつ伸びてきた形）。 */
export function testIndicators(): IndicatorSeries[] {
  return [
    testSeries("jp.nominal_wage_index", 1970, 2025, (y) => 100 * 1.02 ** (y - 2025)),
    testSeries("jp.cpi", 1960, 2025, (y) => 100 * 1.01 ** (y - 2025)),
    testSeries("jp.household_consumption", 2000, 2025, () => 300_000),
    testSeries("jp.household_size", 2000, 2025, () => 4),
    testSeries("jp.university_enrollment_rate", 1960, 2025, () => 50),
    testSeries("jp.unemployment_rate", 1960, 2025, () => 3),
  ];
}

/** テスト用の架空の年収の表（2025年、千円/年）。どの年齢も毎月の給与×12 が 4000、賞与が 1000。 */
export function testEarningsTable(): CrossSectionTable {
  const educations = {
    all: "学歴計",
    junior_high: "中学卒",
    high_school: "高校卒",
    university: "大学卒",
  };
  const ages = [
    "15_19",
    "20_24",
    "25_29",
    "30_34",
    "35_39",
    "40_44",
    "45_49",
    "50_54",
    "55_59",
    "60_64",
    "65_69",
    "70_plus",
  ];
  const rows = Object.keys(educations).flatMap((education) =>
    ages.flatMap((age) => [
      {
        dims: { education, age, component: "scheduled" },
        value: education === "university" ? 4800 : 4000,
      },
      { dims: { education, age, component: "bonus" }, value: 1000 },
    ]),
  );
  return {
    id: "jp.annual_earnings_by_age_education",
    place: "JP",
    title: "テスト用の架空の年収の表",
    unit: "千円/年",
    year: 2025,
    kind: "fact",
    dimensions: {
      education: { title: "学歴", values: educations },
      age: { title: "年齢階級", values: Object.fromEntries(ages.map((age) => [age, age])) },
      component: { title: "内訳", values: { scheduled: "毎月の給与×12", bonus: "賞与" } },
    },
    rows,
    sources: TEST_SOURCE,
  };
}

/** 人生モデルのテスト用のデータ一式（架空）。 */
export function testLifeData(): WorldData {
  return {
    version: "test-life",
    eventCards: [],
    indicators: testIndicators(),
    rules: testRules(),
    tables: [testEarningsTable()],
  };
}
