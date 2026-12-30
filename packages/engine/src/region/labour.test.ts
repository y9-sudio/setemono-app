import type { CrossSectionTable } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { DEFAULT_MACRO_PARAMS } from "../macro/params";
import { overseasImpact } from "../macro/overseas-demand";
import { exportRelianceOf, interpolate, localUnemployment, townExportFactor } from "./labour";

const row = (industry: string, exports: number, all: number) => [
  { dims: { industry, demand: "exports" }, value: exports },
  { dims: { industry, demand: "all" }, value: all },
];
const TABLE: CrossSectionTable = {
  id: "jp.value_added_by_industry_and_demand",
  place: "JP",
  title: "テスト用の表",
  unit: "10億円",
  year: 2020,
  kind: "fact",
  dimensions: {
    industry: {
      title: "産業",
      values: { mining: "鉱業", manufacturing: "製造業", construction: "建設", services: "その他" },
    },
    demand: { title: "需要", values: { exports: "輸出", all: "すべて" } },
  },
  rows: [
    ...row("mining", 0, 10),
    ...row("manufacturing", 60, 200),
    ...row("construction", 0, 90),
    ...row("services", 40, 700),
  ],
  sources: [{ sourceId: "test", accessedOn: "2026-12-30" }],
};

describe("街と仕事に届く海外の動き（P21）", () => {
  const reliance = exportRelianceOf(TABLE);

  it("産業の倍率は、付加価値のうち輸出が生んだ割合の、平均に対する比", () => {
    // 平均 100/1000 = 10%、製造業 30%、それ以外 40/800 = 5%、第2次産業 60/300 = 20%
    expect(reliance.manufacturing).toBeCloseTo(3);
    expect(reliance.other).toBeCloseTo(0.5);
    expect(reliance.secondary).toBeCloseTo(2);
    expect(reliance.nonSecondary).toBeCloseTo(40 / 700 / 0.1);
  });

  it("第2次産業の割合が全国と同じ街は1倍、多い街は強く、少ない街は弱く届く", () => {
    expect(townExportFactor(reliance, 23, 23)).toBeCloseTo(1);
    expect(townExportFactor(reliance, 35, 23)).toBeGreaterThan(1.1);
    expect(townExportFactor(reliance, 10, 23)).toBeLessThan(0.9);
  });

  it("街の失業率：海外から来た変化がなければ、全国 × 街の倍率。変化は産業の倍率の分だけ届く", () => {
    expect(localUnemployment(3, 1.2, 2.5, 0)).toBeCloseTo(3.6);
    // 全国の3%のうち0.2ポイントが海外から。製造業はその3倍（0.6ポイント）届くので、2.8 + 0.6
    expect(localUnemployment(3, 1, 3, 0.2)).toBeCloseTo(3.4);
    expect(localUnemployment(3, 1, 0.5, 0.2)).toBeCloseTo(2.9);
    // 職探しの途中の人がいるので、モデルの下限（0.5%）より下げない（ルール5）
    expect(localUnemployment(2, 1, 3, -2)).toBe(0.5);
  });

  it("調査のあいだは直線でつなぎ、前と後は端の値を使う", () => {
    const points = [
      [1980, 2],
      [1985, 4],
    ] as const;
    expect(interpolate(points, 1960)).toBe(2);
    expect(interpolate(points, 1982)).toBeCloseTo(2.8);
    expect(interpolate(points, 1985)).toBe(4);
    expect(interpolate(points, 2100)).toBe(4);
    expect(interpolate([], 2000)).toBeUndefined();
  });

  it("海外から来た分だけを積み上げる：差がなければ何も出さず、差がなくなると薄れていく", () => {
    const params = () => DEFAULT_MACRO_PARAMS;
    const years = (first: number) =>
      [2030, 2031, 2045].map((year, i) => ({ year, usGap: 0, exports: i === 0 ? first : 0 }));
    expect(overseasImpact(years(0), params).size).toBe(0);
    const impact = overseasImpact(years(-0.2), params);
    expect(impact.get(2030)?.demand).toBeCloseTo(-0.2);
    expect(impact.get(2030)?.unemployment).toBeCloseTo(
      0.2 * DEFAULT_MACRO_PARAMS.JP.okunCoefficient,
    );
    expect(Math.abs(impact.get(2031)?.demand ?? 0)).toBeLessThan(0.2);
  });
});
