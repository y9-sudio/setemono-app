import type { IndicatorSeries } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { SimulationInputError } from "../core/context";
import { indexIndicators, macroInputsFromData } from "./inputs";
import type { MacroParams } from "./params";
import { macroStateFromData, runMacro } from "./run";

/** 架空の系列（テスト用。実在の統計ではない）。 */
function series(id: string, place: string, values: Record<number, number>): IndicatorSeries {
  return {
    id,
    place,
    title: "テスト用の指標",
    unit: "テスト単位",
    period: "calendar_year",
    aggregation: "annual_average",
    priceBasis: { kind: "not_applicable" },
    points: Object.entries(values).map(([year, value]) => ({
      year: Number(year),
      value,
      kind: "fact",
    })),
    sources: [{ sourceId: "test-source", accessedOn: "2026-12-05" }],
  };
}

const YEARS = [2000, 2001, 2002, 2003];
const flat = (value: number): Record<number, number> =>
  Object.fromEntries(YEARS.map((year) => [year, value]));

const table = indexIndicators([
  series("world.crude_oil_price", "WORLD", flat(50)),
  series("jp.usd_jpy", "JP", flat(100)),
  series("jp.basic_discount_rate", "JP", flat(3)),
  series("us.federal_funds_rate", "US", flat(3)),
  series("jp.population", "JP", flat(100e6)),
  series("us.population", "US", flat(300e6)),
  series("jp.working_age_share", "JP", flat(60)),
  series("us.working_age_share", "US", flat(65)),
  series("jp.real_gdp_ppp", "JP", { 2000: 4.8e6 }),
  series("us.real_gdp_ppp", "US", { 2000: 19.5e6 }),
  series("jp.cpi", "JP", { 1999: 99, 2000: 100 }),
  series("us.cpi", "US", { 2000: 100 }),
  series("jp.unemployment_rate", "JP", { 2000: 4.7 }),
  series("us.unemployment_rate", "US", { 2000: 4.0 }),
]);

const COMMON = {
  expectationPersistence: 0.8,
  inflationAnchor: 2,
  gapPersistence: 0.6,
  rateSensitivity: 0.3,
  neutralRateBase: 0,
  neutralRateGrowthLink: 0.5,
  oilDemandEffect: 0.01,
  foreignGapEffect: 0,
  phillipsSlope: 0.2,
  oilPricePassThrough: 0.02,
  fxPassThrough: 0,
  hysteresis: 0.1,
  okunCoefficient: 0.4,
  termPremium: 0.5,
  longRatePolicyWeight: 0.5,
};
const PARAMS: MacroParams = {
  US: { ...COMMON, trendProductivityGrowth: 2 },
  JP: { ...COMMON, catchUpSpeed: 0.05, catchUpCeiling: 0.8 },
};
const ASSUMPTIONS = { inflationWhenUnknown: { JP: 3, US: 1.5 } };

describe("macroInputsFromData", () => {
  it("生産年齢人口 = 総人口 × 生産年齢人口の割合", () => {
    const inputs = macroInputsFromData(table, 2001);
    expect(inputs.JP.workingAgePopulation).toBe(60e6);
    expect(inputs.US.workingAgePopulation).toBe(195e6);
    expect(inputs.oilPriceUsd).toBe(50);
  });

  it("値のない年は推測で埋めずに止まる（ルール1）", () => {
    expect(() => macroInputsFromData(table, 2010)).toThrow(SimulationInputError);
  });
});

describe("macroStateFromData（初期状態）", () => {
  const state = macroStateFromData(table, 2000, ASSUMPTIONS);

  it("生産性は購買力平価の実質GDP（百万ドル）÷ 生産年齢人口", () => {
    expect(state.JP.productivityLog).toBeCloseTo(Math.log((4.8e6 * 1e6) / 60e6), 12);
    expect(state.US.productivityLog).toBeCloseTo(Math.log((19.5e6 * 1e6) / 195e6), 12);
  });

  it("前の年の物価があれば物価上昇率を計算し、なければ仮定の値を使う", () => {
    expect(state.JP.inflation).toBeCloseTo(100 * Math.log(100 / 99), 12);
    expect(state.US.inflation).toBe(1.5);
  });

  it("失業率はデータの値、需給のずれは 0 から始める", () => {
    expect(state.JP.unemployment).toBe(4.7);
    expect(state.JP.structuralUnemployment).toBe(4.7);
    expect(state.US.outputGap).toBe(0);
    expect(state.US.realRateGap).toBe(0);
  });
});

describe("runMacro（通しの計算）", () => {
  const initial = macroStateFromData(table, 2000, ASSUMPTIONS);

  it("始まりの次の年から終わりの年まで、1年ずつ計算する", () => {
    const run = runMacro(initial, 2003, PARAMS, table);
    expect(run.map((entry) => entry.year)).toStrictEqual([2001, 2002, 2003]);
  });

  it("入力を差し替えられる（改変世界モード）", () => {
    const base = runMacro(initial, 2002, PARAMS, table);
    const higherRate = runMacro(initial, 2002, PARAMS, table, {
      inputsForYear: (year) => {
        const inputs = macroInputsFromData(table, year);
        return { ...inputs, US: { ...inputs.US, policyRate: 8 } };
      },
    });
    // 金利の効きは1年遅れなので、2年目に成長率が下がる
    expect(higherRate[1]?.outputs.US.realGrowth).toBeLessThan(base[1]?.outputs.US.realGrowth ?? 0);
  });

  it("同じ入力なら同じ結果になる（ルール3）", () => {
    expect(runMacro(initial, 2003, PARAMS, table)).toStrictEqual(
      runMacro(initial, 2003, PARAMS, table),
    );
  });

  it("終わりの年が始まりの年より前なら止まる", () => {
    expect(() => runMacro(initial, 2000, PARAMS, table)).toThrow(SimulationInputError);
  });
});
