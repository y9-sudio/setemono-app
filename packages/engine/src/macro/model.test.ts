import { describe, expect, it } from "vitest";
import type { MacroYearInputs } from "./inputs";
import { RATE_LIMITS } from "./limits";
import { stepMacro, type CountryState, type MacroShock, type MacroState } from "./model";
import type { CountryParams, MacroParams } from "./params";

/** テスト用の設定値（実際の当てはめの値ではない）。 */
const COMMON: CountryParams = {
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
  JP: {
    ...COMMON,
    foreignGapEffect: 0.3,
    fxPassThrough: 0.05,
    catchUpSpeed: 0.05,
    catchUpCeiling: 0.8,
  },
};

function inputs(year: number, overrides: Partial<MacroYearInputs> = {}): MacroYearInputs {
  return {
    year,
    oilPriceUsd: 50,
    usdJpy: 100,
    JP: { workingAgePopulation: 80e6, policyRate: 3 },
    US: { workingAgePopulation: 200e6, policyRate: 3 },
    ...overrides,
  };
}

const COUNTRY: CountryState = {
  productivityLog: Math.log(100_000),
  outputGap: 0,
  inflation: 2,
  unemployment: 4,
  structuralUnemployment: 4,
  realRateGap: 0,
};

/**
 * 釣り合った状態：生産年齢人口が一定、生産性の伸びは 2%（日本は追いつきの上限にいる）なので
 * 中立の実質金利 = 0.5 × 2 = 1%。政策金利 3%・期待物価上昇率 2% で実質金利も 1%。
 */
const STEADY: MacroState = {
  year: 2000,
  inputs: inputs(2000),
  US: COUNTRY,
  JP: { ...COUNTRY, productivityLog: COUNTRY.productivityLog + Math.log(0.8) },
};

describe("stepMacro（マクロモデルの1年）", () => {
  it("釣り合った状態では、成長率は潜在成長率、物価・失業率は変わらない", () => {
    const { outputs, state } = stepMacro(STEADY, inputs(2001), PARAMS);
    for (const country of ["US", "JP"] as const) {
      expect(outputs[country].potentialGrowth).toBeCloseTo(2, 10);
      expect(outputs[country].realGrowth).toBeCloseTo(2, 10);
      expect(outputs[country].outputGap).toBeCloseTo(0, 10);
      expect(outputs[country].inflation).toBeCloseTo(2, 10);
      expect(outputs[country].unemployment).toBeCloseTo(4, 10);
      // 長期金利 = 0.5 + 0.5 × 3 + 0.5 × (1 + 2)
      expect(outputs[country].longRate).toBeCloseTo(3.5, 10);
      expect(outputs[country].limited).toStrictEqual([]);
    }
    expect(state.year).toBe(2001);
    expect(state.US.productivityLog).toBeCloseTo(STEADY.US.productivityLog + 0.02, 12);
  });

  it("次の年でない入力は受け付けない", () => {
    expect(() => stepMacro(STEADY, inputs(2003), PARAMS)).toThrow(RangeError);
  });

  it("政策金利を上げると、翌年に成長率と物価上昇率が下がり、失業率が上がる", () => {
    const highRate = { US: { workingAgePopulation: 200e6, policyRate: 6 } };
    const base1 = stepMacro(STEADY, inputs(2001), PARAMS);
    const tight1 = stepMacro(STEADY, inputs(2001, highRate), PARAMS);
    // その年は長期金利だけが動く（需給のずれへの効きは1年遅れ）
    expect(tight1.outputs.US.realGrowth).toBeCloseTo(base1.outputs.US.realGrowth, 12);
    expect(tight1.outputs.US.longRate).toBeGreaterThan(base1.outputs.US.longRate);
    expect(tight1.state.US.realRateGap).toBeCloseTo(3, 10);

    const base2 = stepMacro(base1.state, inputs(2002), PARAMS).outputs.US;
    const tight2 = stepMacro(tight1.state, inputs(2002), PARAMS).outputs.US;
    expect(tight2.realGrowth).toBeLessThan(base2.realGrowth);
    expect(tight2.inflation).toBeLessThan(base2.inflation);
    expect(tight2.unemployment).toBeGreaterThan(base2.unemployment);
  });

  it("原油が上がると、物価上昇率が上がり、成長率が下がる", () => {
    const base = stepMacro(STEADY, inputs(2001), PARAMS).outputs;
    const oil = stepMacro(STEADY, inputs(2001, { oilPriceUsd: 100 }), PARAMS).outputs;
    for (const country of ["US", "JP"] as const) {
      expect(oil[country].inflation).toBeGreaterThan(base[country].inflation);
      expect(oil[country].realGrowth).toBeLessThan(base[country].realGrowth);
    }
  });

  it("円安は日本の物価だけを押し上げる", () => {
    const base = stepMacro(STEADY, inputs(2001), PARAMS).outputs;
    const weakYen = stepMacro(STEADY, inputs(2001, { usdJpy: 120 }), PARAMS).outputs;
    expect(weakYen.JP.inflation).toBeGreaterThan(base.JP.inflation);
    expect(weakYen.US.inflation).toBeCloseTo(base.US.inflation, 12);
  });

  it("アメリカの景気の変化が日本に伝わる（D11）", () => {
    const shock: MacroShock = {
      eventCardId: "test-event",
      country: "US",
      year: 2001,
      target: "demand",
      size: -3,
    };
    const { outputs } = stepMacro(STEADY, inputs(2001), PARAMS, [shock]);
    expect(outputs.US.outputGap).toBeCloseTo(-3, 10);
    expect(outputs.JP.outputGap).toBeCloseTo(-0.9, 10);
  });

  it("出来事のずれは、その国・その年・その対象にだけ効く", () => {
    const shocks: MacroShock[] = [
      { eventCardId: "a", country: "JP", year: 2001, target: "price", size: 5 },
      { eventCardId: "b", country: "JP", year: 2002, target: "demand", size: -5 },
    ];
    const { outputs } = stepMacro(STEADY, inputs(2001), PARAMS, shocks);
    expect(outputs.JP.inflation).toBeCloseTo(7, 10);
    expect(outputs.JP.outputGap).toBeCloseTo(0, 10);
    expect(outputs.US.inflation).toBeCloseTo(2, 10);
  });

  it("日本の生産性は、アメリカとの差が大きいほど速く伸び、上限で止まる（追いつき）", () => {
    const far: MacroState = {
      ...STEADY,
      JP: { ...STEADY.JP, productivityLog: STEADY.US.productivityLog + Math.log(0.3) },
    };
    const farGrowth = stepMacro(far, inputs(2001), PARAMS).outputs.JP.productivityGrowth;
    const atCeiling = stepMacro(STEADY, inputs(2001), PARAMS).outputs.JP.productivityGrowth;
    // 2 + 0.05 × 100 × (ln 0.8 − ln 0.3)
    expect(farGrowth).toBeCloseTo(2 + 5 * Math.log(0.8 / 0.3), 10);
    expect(atCeiling).toBeCloseTo(2, 10);
  });

  it("生産年齢人口が減ると、潜在成長率が下がる", () => {
    const shrinking = stepMacro(
      STEADY,
      inputs(2001, { JP: { workingAgePopulation: 79.2e6, policyRate: 3 } }),
      PARAMS,
    ).outputs.JP;
    expect(shrinking.workingAgeGrowth).toBeCloseTo(100 * Math.log(0.99), 10);
    expect(shrinking.potentialGrowth).toBeCloseTo(2 + 100 * Math.log(0.99), 10);
  });

  it("変化の速さの上限で止め、止めた項目を記録する（ルール5）", () => {
    const crash: MacroShock = {
      eventCardId: "test-event",
      country: "US",
      year: 2001,
      target: "demand",
      size: -40,
    };
    const { outputs } = stepMacro(STEADY, inputs(2001), PARAMS, [crash]);
    expect(outputs.US.realGrowth).toBe(RATE_LIMITS.growth.min);
    expect(outputs.US.limited).toContain("realGrowth");
    expect(outputs.US.inflation).toBeGreaterThanOrEqual(2 - RATE_LIMITS.inflationChange);
    expect(outputs.US.unemployment).toBeLessThanOrEqual(4 + RATE_LIMITS.unemploymentChange);
  });

  it("同じ入力なら同じ結果になり、前の状態を書き換えない（ルール3）", () => {
    const snapshot = JSON.stringify(STEADY);
    const a = stepMacro(STEADY, inputs(2001, { oilPriceUsd: 80 }), PARAMS);
    const b = stepMacro(STEADY, inputs(2001, { oilPriceUsd: 80 }), PARAMS);
    expect(a).toStrictEqual(b);
    expect(JSON.stringify(STEADY)).toBe(snapshot);
  });
});
