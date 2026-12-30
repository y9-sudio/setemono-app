import { describe, expect, it } from "vitest";
import { loadAllWorldData } from "../support/load-data";

/**
 * P18 で埋めた街の数字（1950〜1982年と、国勢調査の間の年）の確かめ。
 * - もとの資料の値がそのまま入っている（人口・世帯数・年齢の割合）
 * - 区域や調べ方の違う値を、続きの値として混ぜていない
 */
const data = loadAllWorldData();
const series = new Map((data.indicators ?? []).map((item) => [item.id, item]));
const at = (id: string, year: number): number | undefined =>
  series.get(id)?.points.find((point) => point.year === year)?.value;
const years = (id: string): number[] => (series.get(id)?.points ?? []).map(({ year }) => year);
const AGE_KEYS = ["child_population_share", "working_age_share", "aging_rate"] as const;

describe("P18 で埋めた街の数字", () => {
  it("資料の値がそのまま入っている", () => {
    // 横浜市の長期時系列データ
    expect(at("jp-14100.households", 1965)).toBe(481943);
    // 1970年国勢調査の報告書：川崎市の世帯数、札幌市の65歳以上の割合
    expect(at("jp-14130.households", 1970)).toBe(289959);
    expect(at("jp-01100.aging_rate", 1970)).toBe(4.58);
    // 沖縄市統計書（コザ市と美里村の合計）
    expect(at("jp-47211.population", 1960)).toBe(66658);
    // 名古屋市の普通会計（千円）
    expect(at("jp-23100.ordinary_account_revenue", 1970)).toBe(105561895);
  });

  it("年齢3区分の割合は、足した年もそろっていて、合計が100%になる", () => {
    for (const id of series.keys()) {
      if (!/^jp-\d{5}\.aging_rate$/.test(id)) continue;
      const place = id.split(".")[0] ?? "";
      for (const year of years(id)) {
        const sum = AGE_KEYS.reduce(
          (total, key) => total + (at(`${place}.${key}`, year) ?? NaN),
          0,
        );
        expect(Math.abs(sum - 100), `${id} ${String(year)}`).toBeLessThan(0.03);
        // 年齢の割合は、その年の人口の値がある年だけ（区域が合うことを確かめるため）
        expect(at(`${place}.population`, year), `${id} ${String(year)}`).toBeDefined();
      }
    }
  });

  it("区域が違う年は埋めない（名古屋市の1960年の前後、1970年の広島市）", () => {
    expect(years("jp-23100.population").filter((year) => year < 1965)).toEqual([1950, 1955, 1960]);
    expect(years("jp-23100.aging_rate")).not.toContain(1960);
    expect(years("jp-34100.aging_rate").filter((year) => year < 1980)).toEqual([1975]);
  });

  it("間の年の人口は、前後の年と大きくずれない（区域が広がった市を除く）", () => {
    // 市町村の編入で増えた年：静岡市の1969年、相模原市の2006・2007年、熊本市の2010年
    const merged = new Set(["jp-22100 1969", "jp-14150 2006", "jp-14150 2007", "jp-43100 2010"]);
    for (const place of ["jp-14100", "jp-14130", "jp-14150", "jp-23100", "jp-22100", "jp-43100"]) {
      const list = years(`${place}.population`);
      for (const year of list.filter((y) => list.includes(y - 1))) {
        if (merged.has(`${place} ${String(year)}`)) continue;
        const ratio =
          (at(`${place}.population`, year) ?? NaN) / (at(`${place}.population`, year - 1) ?? NaN);
        // 横浜市の1965年が最大（1964年の推計から6.7%）
        expect(Math.abs(ratio - 1), `${place} ${String(year)}`).toBeLessThan(0.07);
      }
    }
  });

  it("1983年より前の地価は別の指標で、1983年からの指標とは年が重ならない", () => {
    for (const place of ["jp-14100", "jp-14130", "jp-14150", "jp-23100"]) {
      expect(years(`${place}.residential_land_price_before_1983`).at(-1)).toBe(1982);
      expect(years(`${place}.residential_land_price`)[0]).toBe(1983);
    }
  });
});
