import type { CrossSectionTable, IndicatorSeries } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { testContext, testIndicators, testInitial, testLifeData } from "../test-helpers";
import { indicatorAt } from "./economy";
import {
  cohortEducation,
  COHORT_EDUCATION_TABLE_ID,
  drawHighSchool,
  drawUniversity,
  highSchoolRate,
  isHighSchoolChoiceYear,
  playFromYearOf,
  schoolNamesIn,
  universityRate,
} from "./schools";

const SOURCES = [{ sourceId: "test-source", accessedOn: "2026-12-27" }];

/** テスト用の架空の学歴の割合（65〜69歳：中等30%・高等10%、60〜64歳：中等50%・高等50%）。 */
const cohortTable: CrossSectionTable = {
  id: COHORT_EDUCATION_TABLE_ID,
  place: "JP",
  title: "テスト用の架空の学歴の割合",
  unit: "%",
  year: 1990,
  kind: "fact",
  dimensions: {
    age: { title: "年齢", values: { "65_69": "65〜69歳", "60_64": "60〜64歳" } },
    education: {
      title: "学歴",
      values: { primary: "初等", secondary: "中等", higher: "高等" },
    },
  },
  rows: [
    { dims: { age: "65_69", education: "primary" }, value: 60 },
    { dims: { age: "65_69", education: "secondary" }, value: 30 },
    { dims: { age: "65_69", education: "higher" }, value: 10 },
    { dims: { age: "60_64", education: "primary" }, value: 0 },
    { dims: { age: "60_64", education: "secondary" }, value: 50 },
    { dims: { age: "60_64", education: "higher" }, value: 50 },
  ],
  sources: SOURCES,
};

function series(id: string, points: readonly (readonly [number, number])[]): IndicatorSeries {
  const template = testIndicators()[0];
  if (template === undefined) throw new Error("テスト用の指標がありません");
  return {
    ...template,
    id,
    points: points.map(([year, value]) => ({ year, value, kind: "fact" })),
  };
}

const life = testLifeData();
const ctx = testContext({
  initial: testInitial({ birthYear: 1925, startYear: 1925 }),
  data: {
    ...life,
    tables: [...(life.tables ?? []), cohortTable],
    indicators: [
      ...(life.indicators ?? []),
      series("jp.high_school_enrollment_rate", [
        [1950, 40],
        [1951, 89.9],
        [1952, 90],
      ]),
      series("jp.monthly_cash_earnings_before_1970", [
        [1950, 1000],
        [1970, 5000],
      ]),
    ],
  },
});

describe("学歴の割合（1990年の国勢調査）", () => {
  it("生まれた年から年齢の階級を選ぶ（1920年生まれは、いちばん上の階級）", () => {
    expect(cohortEducation(ctx, 1920)).toStrictEqual({
      secondaryOrHigher: 40,
      higher: 10,
      kind: "fact",
    });
    expect(cohortEducation(ctx, 1925)?.higher).toBe(10);
    expect(cohortEducation(ctx, 1926)?.higher).toBe(50);
    expect(cohortEducation(ctx, 1950)).toBeUndefined();
  });

  it("高校進学率のある年はその値、ない年は年代の割合を使う", () => {
    expect(highSchoolRate(ctx, 1935)).toMatchObject({ value: 40, source: "indicator" });
    expect(highSchoolRate(ctx, 1925)).toMatchObject({ value: 40, source: "cohort" });
    expect(universityRate(ctx, 1925)).toMatchObject({ value: 10, source: "cohort" });
  });
});

describe("15歳で進路を選ぶ時代", () => {
  it("統計の始まる前と、進学率が90%に届かない年だけ", () => {
    expect([1940, 1950, 1951, 1952].map((year) => isHighSchoolChoiceYear(ctx, year))).toStrictEqual(
      [true, true, true, false],
    );
    // 高校進学率のデータがないときは選ばない
    expect(isHighSchoolChoiceYear(testContext({ data: life }), 1940)).toBe(false);
  });

  it("抽選はシードだけで決まり、割合100%なら必ず進む", () => {
    expect(drawHighSchool(ctx, 1925, 1940)).toBe(drawHighSchool(ctx, 1925, 1940));
    for (let seed = 1; seed <= 20; seed += 1) {
      expect(drawHighSchool({ ...ctx, seed }, 1926, 1941)).toBe(true);
    }
    expect(drawUniversity(testContext({ data: life }), 1925, 1943)).toBe(false);
  });
});

describe("古い統計でつないだ値（P11）", () => {
  it("最初の年の値 × 古い統計の比。種類は extrapolation。古い統計にない年は値なし", () => {
    const first = indicatorAt(ctx, "jp.nominal_wage_index", 1970, "growth");
    const linked = indicatorAt(ctx, "jp.nominal_wage_index", 1950, "growth");
    expect(linked?.kind).toBe("extrapolation");
    expect(linked?.value).toBeCloseTo((first?.value ?? 0) / 5, 10);
    expect(indicatorAt(ctx, "jp.nominal_wage_index", 1949, "growth")).toBeUndefined();
  });
});

describe("始まりの年と学校の名前", () => {
  it("始まりの年は、省略すると最初の年", () => {
    expect(playFromYearOf(testInitial({ startYear: 1930 }))).toBe(1930);
    expect(playFromYearOf(testInitial({ startYear: 1930, playFromYear: 1947 }))).toBe(1947);
  });

  it("新制高等学校の始まった1948年から、いまの学校の名前にする", () => {
    expect(schoolNamesIn(1947).oldSystem).toBe(true);
    expect(schoolNamesIn(1948)).toMatchObject({ secondary: "高校", oldSystem: false });
  });
});
