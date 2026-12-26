import type { IndicatorSeries } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { indexIndicators, type MacroYearInputs } from "../macro/inputs";
import type { MacroShock } from "../macro/model";
import { applyInputChanges, applyShockChanges, changeStartYear } from "./macroPaths";

/** 架空の系列（テスト用。実在の統計ではない）。 */
function series(id: string, values: Record<number, number>): IndicatorSeries {
  return {
    id,
    place: id.startsWith("world.") ? "WORLD" : "JP",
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
    sources: [{ sourceId: "test-source", accessedOn: "2026-12-26" }],
  };
}

const table = indexIndicators([
  series("jp.usd_jpy", { 2000: 200, 2001: 150, 2002: 100, 2003: 100 }),
  series("world.crude_oil_price", { 2000: 10, 2001: 40, 2002: 40 }),
]);

function inputs(year: number, usdJpy: number, oil = 40): MacroYearInputs {
  return {
    year,
    oilPriceUsd: oil,
    usdJpy,
    JP: { workingAgePopulation: 1, policyRate: 2 },
    US: { workingAgePopulation: 1, policyRate: 3 },
  };
}

describe("改変を入力に当てる", () => {
  it("add と set_level は期間の中だけ、強さの割合で効く", () => {
    const add = { kind: "add", input: "jp_policy_rate", from: 2001, to: 2002, value: 1 } as const;
    const set = {
      kind: "set_level",
      input: "us_policy_rate",
      from: 2001,
      to: 2001,
      value: 7,
    } as const;
    const changes = [
      { change: add, strength: 0.5 },
      { change: set, strength: 0.5 },
    ];
    expect(applyInputChanges(inputs(2000, 200), changes, table).JP.policyRate).toBe(2);
    const y2001 = applyInputChanges(inputs(2001, 150), changes, table);
    expect(y2001.JP.policyRate).toBe(2.5);
    expect(y2001.US.policyRate).toBe(5);
    expect(applyInputChanges(inputs(2003, 100), changes, table).JP.policyRate).toBe(2);
  });

  it("remove_jump：期間の中は起点の水準、期間より後は実際の値をその分だけ割り引く", () => {
    const change = { kind: "remove_jump", input: "usd_jpy", from: 2000, to: 2002 } as const;
    const full = [{ change, strength: 1 }];
    expect(applyInputChanges(inputs(2000, 200), full, table).usdJpy).toBe(200);
    expect(applyInputChanges(inputs(2001, 150), full, table).usdJpy).toBeCloseTo(200);
    expect(applyInputChanges(inputs(2003, 100), full, table).usdJpy).toBeCloseTo(200);
    // 強さ 0.5 は比の半分（幾何平均）
    expect(
      applyInputChanges(inputs(2003, 100), [{ change, strength: 0.5 }], table).usdJpy,
    ).toBeCloseTo(100 * Math.sqrt(2));
  });

  it("強さ 0 なら何も変わらない", () => {
    const changes = [
      {
        change: { kind: "remove_jump", input: "oil_price", from: 2000, to: 2001 } as const,
        strength: 0,
      },
      {
        change: { kind: "add", input: "usd_jpy", from: 2000, to: 2003, value: 50 } as const,
        strength: 0,
      },
    ];
    expect(applyInputChanges(inputs(2002, 100), changes, table)).toStrictEqual(inputs(2002, 100));
  });

  it("出来事のずれは (1 − 強さ) 倍になり、ほかの出来事は変わらない", () => {
    const shocks: MacroShock[] = [
      { eventCardId: "a", year: 2001, country: "JP", target: "price", size: 4 },
      { eventCardId: "b", year: 2001, country: "JP", target: "price", size: 2 },
    ];
    const changes = [
      { change: { kind: "remove_shocks" as const, eventCardIds: ["a"] }, strength: 0.75 },
    ];
    const [a, b] = applyShockChanges(shocks, changes);
    expect(a?.size).toBe(1);
    expect(b).toBe(shocks[1]);
  });

  it("分岐の最初の年", () => {
    expect(
      changeStartYear({ kind: "remove_jump", input: "oil_price", from: 1973, to: 1974 }, 1974),
    ).toBe(1974);
    expect(
      changeStartYear({ kind: "add", input: "usd_jpy", from: 1990, to: 1995, value: 1 }, 1980),
    ).toBe(1990);
    expect(changeStartYear({ kind: "remove_shocks", eventCardIds: ["x"] }, 2009)).toBe(2009);
  });
});
