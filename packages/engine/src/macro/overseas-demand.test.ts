import { describe, expect, it } from "vitest";
import type { OtherCountryOutputs, OtherMacroShock } from "./others";
import {
  demandEffect,
  exportShareAt,
  foreignDemand,
  overseasDemand,
  repeatedShocks,
  totalOverseasDemand,
} from "./overseas-demand";

const outputs = (part: Partial<OtherCountryOutputs>): OtherCountryOutputs => ({
  realGrowth: 0,
  potentialGrowth: 0,
  workingAgeGrowth: 0,
  productivityGrowth: 0,
  outputGap: 0,
  ownGap: 0,
  inflation: 0,
  unemployment: undefined,
  limited: [],
  ...part,
});
const table = new Map([
  [
    "jp.export_share_cn",
    new Map([
      [2024, 2],
      [2025, 3],
    ]),
  ],
]);
const SHOCKS: readonly OtherMacroShock[] = [
  { eventCardId: "a", country: "CN", year: 1988, target: "price", size: 10 },
  { eventCardId: "a", country: "CN", year: 1989, untilYear: 1990, target: "demand", size: -6 },
];

describe("海外の景気が日本に届く計算（P20）", () => {
  it("輸出の割合は、実績の後は最後の実績のまま。統計の始まる前は値を作らない（ルール1）", () => {
    expect(exportShareAt(table, "CN", 2024)).toBe(2);
    expect(exportShareAt(table, "CN", 2080)).toBe(3);
    expect(exportShareAt(table, "CN", 1970)).toBeUndefined();
    expect(exportShareAt(table, "KR", 2024)).toBeUndefined();
  });

  it("届く幅 ＝ 強さ × 輸出の割合 × その国の需要のずれ", () => {
    expect(demandEffect(3, -10)).toBeCloseTo(-0.3);
    expect(demandEffect(3, -10, 2)).toBeCloseTo(-0.6);
    expect(demandEffect(3, -10, 0)).toBeCloseTo(0);
  });

  it("届けるのはその国だけの事情の分。アメリカや原油から来た分は入れない", () => {
    expect(foreignDemand(outputs({ outputGap: -5, ownGap: -2 }))).toBe(-2);
    // 改変世界で伸びの基調が変わったら、その年に失われた伸びも足す
    expect(
      foreignDemand(outputs({ potentialGrowth: 5 }), outputs({ potentialGrowth: 8 })),
    ).toBeCloseTo(-3);
  });

  it("年ごとに合計する。輸出の統計がない年は 0", () => {
    const run = [1970, 2025].map((year) => ({ year, outputs: outputs({ ownGap: -10 }) }));
    const demand = overseasDemand(table, { CN: run, KR: run }, { CN: 2 });
    expect(totalOverseasDemand(demand, 1970)).toBe(0);
    expect(totalOverseasDemand(demand, 2025)).toBeCloseTo(-0.6);
    expect(demand.get(2025)?.KR).toBeUndefined();
  });

  it("過去の出来事のずれを、別の年に1年だけ、強さを掛けてもう一度起こす", () => {
    const change = {
      kind: "repeat_shock" as const,
      eventCardId: "a",
      country: "CN" as const,
      target: "demand" as const,
      year: 2030,
    };
    expect(repeatedShocks(SHOCKS, [{ change, strength: 0.5 }])).toStrictEqual([
      { eventCardId: "a", country: "CN", year: 2030, target: "demand", size: -3 },
    ]);
    expect(() =>
      repeatedShocks(SHOCKS, [{ change: { ...change, country: "KR" }, strength: 1 }]),
    ).toThrow("出来事のずれがありません");
  });
});
