import type { IndicatorSeries } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { createInitialState } from "../core/state";
import { testContext, testInitial } from "../test-helpers";
import { appliesToRegion, updateRegion } from "./update";

/** 架空の系列（テスト用。実在の統計ではない）。 */
function series(id: string, place: string, points: [number, number][]): IndicatorSeries {
  return {
    id,
    place,
    title: "テスト用の指標",
    unit: "テスト単位",
    period: "calendar_year",
    aggregation: "point_in_time",
    priceBasis: { kind: "not_applicable" },
    points: points.map(([year, value]) => ({ year, value, kind: "fact" })),
    sources: [{ sourceId: "test-source", accessedOn: "2026-12-05" }],
  };
}

const data = {
  version: "test",
  eventCards: [],
  indicators: [
    series("jp-28214.test_local", "JP-28214", [
      [1960, 5],
      [1965, 7],
    ]),
    series("jp-28.test_prefecture", "JP-28", [[1960, 50]]),
    series("jp-28202.test_other_city", "JP-28202", [[1960, 9]]),
    series("jp-13.test_other_prefecture", "JP-13", [[1960, 99]]),
    series("jp.test_country", "JP", [[1960, 1]]),
  ],
};

describe("appliesToRegion", () => {
  it("舞台そのものと、それを含む都道府県の指標だけを使う", () => {
    expect(appliesToRegion("JP-28214", "JP-28214")).toBe(true);
    expect(appliesToRegion("JP-28", "JP-28214")).toBe(true);
    expect(appliesToRegion("JP-28202", "JP-28214")).toBe(false);
    expect(appliesToRegion("JP-13", "JP-28214")).toBe(false);
    expect(appliesToRegion("JP-2", "JP-28214")).toBe(false);
  });

  it("国と世界の指標は使わない（手順1で扱う）", () => {
    expect(appliesToRegion("JP", "JP-28214")).toBe(false);
    expect(appliesToRegion("WORLD", "JP-28214")).toBe(false);
  });
});

describe("updateRegion（手順3）", () => {
  const state = createInitialState(testInitial({ homePlace: "JP-28214" }));

  it("その年の舞台の指標を、種類（fact など）つきで読む", () => {
    const next = updateRegion(state, 1960, testContext({ data }));
    expect(next.region.indicators).toStrictEqual({
      "jp-28214.test_local": { value: 5, kind: "fact" },
      "jp-28.test_prefecture": { value: 50, kind: "fact" },
    });
    expect(next.region.place).toBe("JP-28214");
  });

  it("値のない年は前の年の値で埋めず、その指標を入れない（ルール1）", () => {
    const at1960 = updateRegion(state, 1960, testContext({ data }));
    const at1961 = updateRegion(at1960, 1961, testContext({ data }));
    expect(at1961.region.indicators).toStrictEqual({});
    const at1965 = updateRegion(at1961, 1965, testContext({ data }));
    expect(at1965.region.indicators).toStrictEqual({
      "jp-28214.test_local": { value: 7, kind: "fact" },
    });
  });

  it("史実からのずれ度は 0 のまま（主人公の影響は P4 以降）で、前の状態を書き換えない", () => {
    const snapshot = JSON.stringify(state);
    const next = updateRegion(state, 1960, testContext({ data }));
    expect(next.region.deviation).toBe(0);
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it("国・世界の層は変えない", () => {
    const next = updateRegion(state, 1960, testContext({ data }));
    expect(next.countries).toBe(state.countries);
    expect(next.world).toBe(state.world);
  });
});
