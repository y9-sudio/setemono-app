import type { IndicatorSeries } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { createInitialState } from "../core/state";
import { testContext, testInitial } from "../test-helpers";
import { updateWorldAndCountries } from "./update";

/** 架空の系列（テスト用。実在の統計ではない）。 */
function series(id: string, place: string, points: [number, number][]): IndicatorSeries {
  return {
    id,
    place,
    title: "テスト用の指標",
    unit: "テスト単位",
    period: "calendar_year",
    aggregation: "annual_average",
    priceBasis: { kind: "not_applicable" },
    points: points.map(([year, value]) => ({ year, value, kind: "fact" })),
    sources: [{ sourceId: "test-source", accessedOn: "2026-12-04" }],
  };
}

const data = {
  version: "test",
  eventCards: [],
  indicators: [
    series("jp.test_a", "JP", [
      [1960, 1],
      [1962, 3],
    ]),
    series("us.test_b", "US", [[1960, 10]]),
    series("world.test_c", "WORLD", [[1960, 100]]),
    series("jp-28214.test_local", "JP-28214", [[1960, 5]]),
  ],
};

describe("updateWorldAndCountries（手順1）", () => {
  const state = createInitialState(testInitial());

  it("その年の世界・日本・アメリカの値を、種類（fact など）つきで読む", () => {
    const next = updateWorldAndCountries(state, 1960, testContext({ data }));
    expect(next.countries.JP.indicators).toStrictEqual({ "jp.test_a": { value: 1, kind: "fact" } });
    expect(next.countries.US.indicators).toStrictEqual({
      "us.test_b": { value: 10, kind: "fact" },
    });
    expect(next.world.indicators).toStrictEqual({ "world.test_c": { value: 100, kind: "fact" } });
  });

  it("値のない年は前の年の値で埋めず、その指標を入れない（ルール1）", () => {
    const at1960 = updateWorldAndCountries(state, 1960, testContext({ data }));
    const at1961 = updateWorldAndCountries(at1960, 1961, testContext({ data }));
    expect(at1961.countries.JP.indicators).toStrictEqual({});
    expect(at1961.countries.US.indicators).toStrictEqual({});
    const at1962 = updateWorldAndCountries(at1961, 1962, testContext({ data }));
    expect(at1962.countries.JP.indicators["jp.test_a"]).toStrictEqual({ value: 3, kind: "fact" });
  });

  it("地域・街区の指標はここでは扱わない（手順3で扱う）", () => {
    const next = updateWorldAndCountries(state, 1960, testContext({ data }));
    expect(next.region.indicators).toStrictEqual({});
    expect(JSON.stringify(next)).not.toContain("jp-28214.test_local");
  });

  it("前の状態を書き換えない", () => {
    const snapshot = JSON.stringify(state);
    updateWorldAndCountries(state, 1960, testContext({ data }));
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it("指標データがなければ空のまま", () => {
    const next = updateWorldAndCountries(state, 1960, testContext());
    expect(next.countries).toStrictEqual({
      JP: { indicators: {} },
      US: { indicators: {} },
      CN: { indicators: {} },
      KR: { indicators: {} },
      DE: { indicators: {} },
    });
  });
});
