import { describe, expect, it } from "vitest";
import { RATE_LIMITS } from "./limits";
import {
  otherDataEndYear,
  otherStateAt,
  runOtherCountry,
  stepOtherCountry,
  type OtherCountryInputs,
  type OtherCountryParams,
  type OtherCountryState,
} from "./others";

const params: OtherCountryParams = {
  catchUpSpeed: 0.05,
  catchUpCeiling: 1,
  expectationPersistence: 0.5,
  inflationAnchor: 2,
  gapPersistence: 0.5,
  foreignGapEffect: 0.2,
  oilDemandEffect: 0,
  phillipsSlope: 0.3,
  oilPricePassThrough: 0.02,
  hysteresis: 0,
  okunCoefficient: 0.4,
};
const state: OtherCountryState = {
  productivityLog: 10,
  outputGap: 0,
  ownGap: 0,
  inflation: 2,
  unemployment: 5,
  structuralUnemployment: 5,
};
const inputs: OtherCountryInputs = {
  year: 2000,
  workingAgeGrowth: 1,
  oilChange: 0,
  leader: { previousProductivityLog: 10, productivityGrowth: 1.5, outputGap: 0 },
};
const step = (
  prev: Partial<OtherCountryState> = {},
  input: Partial<OtherCountryInputs> = {},
  shocks: Parameters<typeof stepOtherCountry>[4] = [],
) => stepOtherCountry("KR", { ...state, ...prev }, { ...inputs, ...input }, params, shocks);

describe("中国・韓国・ドイツのモデル（P19）", () => {
  it("生産性がアメリカと同じなら、成長率は 生産年齢人口の伸び + アメリカの生産性の伸び", () => {
    const { outputs } = step();
    expect(outputs.realGrowth).toBeCloseTo(2.5);
    expect(outputs.inflation).toBeCloseTo(2);
    expect(outputs.unemployment).toBeCloseTo(5);
    expect(outputs.limited).toStrictEqual([]);
  });

  it("生産性が低いほど速く追いつく", () => {
    const poor = step({ productivityLog: 9 }).outputs.realGrowth;
    const middle = step({ productivityLog: 9.5 }).outputs.realGrowth;
    expect(poor).toBeCloseTo(2.5 + 5);
    expect(middle).toBeGreaterThan(2.5);
    expect(poor).toBeGreaterThan(middle);
  });

  it("アメリカの不況は、需給のずれを通して成長・物価・失業に届く", () => {
    const { outputs } = step({}, { leader: { ...inputs.leader, outputGap: -5 } });
    expect(outputs.outputGap).toBeCloseTo(-1);
    expect(outputs.realGrowth).toBeCloseTo(1.5);
    expect(outputs.inflation).toBeCloseTo(1.7);
    expect(outputs.unemployment).toBeCloseTo(5.4);
  });

  it("出来事のずれは、その国の、決めた期間だけに効く", () => {
    const shock = {
      eventCardId: "test",
      country: "KR",
      year: 2000,
      untilYear: 2001,
      target: "productivity",
      size: 2,
    } as const;
    expect(step({}, {}, [shock]).outputs.realGrowth).toBeCloseTo(4.5);
    expect(step({}, { year: 2001 }, [shock]).outputs.realGrowth).toBeCloseTo(4.5);
    expect(step({}, { year: 2002 }, [shock]).outputs.realGrowth).toBeCloseTo(2.5);
    expect(step({}, {}, [{ ...shock, country: "DE" }]).outputs.realGrowth).toBeCloseTo(2.5);
  });

  it("変化の速さの上限で止め、止めた項目を記録する（ルール5）", () => {
    const { outputs } = step({}, {}, [
      { eventCardId: "test", country: "KR", year: 2000, target: "demand", size: -60 },
    ]);
    expect(outputs.realGrowth).toBe(RATE_LIMITS.growth.min);
    expect(outputs.limited).toContain("realGrowth");
  });

  it("失業率の統計が始まる前は計算せず、始まった年の値から続ける", () => {
    const run = runOtherCountry({
      country: "KR",
      startYear: 1989,
      start: { ...state, unemployment: undefined, structuralUnemployment: undefined },
      endYear: 1992,
      params,
      workingAge: () => 1e7,
      oilPrice: () => 20,
      leader: () => inputs.leader,
      unemploymentAt: (year) => (year === 1991 ? 3 : undefined),
    });
    expect(run.map((year) => year.outputs.unemployment)).toStrictEqual([
      undefined,
      undefined,
      expect.closeTo(3),
    ]);
  });
});

describe("データから状態を作る", () => {
  const table = new Map(
    Object.entries({
      "de.real_gdp": { 2023: 100, 2024: 102 },
      "de.real_gdp_ppp": { 2023: 5 },
      "de.cpi": { 2023: 100, 2024: 103 },
      "de.unemployment_rate": { 2024: 3.4 },
      "de.population": { 2023: 80, 2024: 80 },
      "de.working_age_share": { 2023: 60, 2024: 60 },
    }).map(([id, values]) => [
      id,
      new Map(Object.entries(values).map(([year, value]) => [Number(year), value] as const)),
    ]),
  );

  it("購買力平価の値のない年は、実質GDPの伸びでつなぐ", () => {
    const made = otherStateAt(table, "DE", 2024);
    expect(made.productivityLog).toBeCloseTo(Math.log((5e6 * 1.02) / 48));
    expect(made.inflation).toBeCloseTo(100 * Math.log(1.03));
    expect(made.unemployment).toBe(3.4);
  });

  it("必要な値がなければ例外にする（推測で埋めない）", () => {
    expect(() => otherStateAt(table, "DE", 2023)).toThrow("de.cpi");
    expect(otherDataEndYear(table, "DE")).toBe(2024);
    expect(otherDataEndYear(table, "CN")).toBeUndefined();
  });
});
