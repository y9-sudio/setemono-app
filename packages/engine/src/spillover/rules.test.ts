import type { SpilloverRule } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { effectiveSpillover, spilloverValues, usCounterpart, type SpilloverInputs } from "./rules";

/** 架空の波及ルール（テスト用。実在の検証結果ではない）。 */
function rule(overrides: Partial<SpilloverRule> = {}): SpilloverRule {
  return {
    id: "us-jp.test_share",
    from: "US",
    to: "JP",
    trend: "テスト用の割合",
    lagYears: { estimate: 2.4, min: 1, max: 4 },
    strength: 0.5,
    affects: [{ layer: "country", indicator: "jp.test_share" }],
    evidence: [{ sourceId: "test-source", accessedOn: "2026-12-26" }],
    verified: true,
    ...overrides,
  };
}

/** アメリカの値は毎年 2 ずつ増える（2000年=10）。日本の実績は 2010年の 40 まで。 */
function inputs(overrides: Partial<SpilloverInputs> = {}): SpilloverInputs {
  return {
    japanLastFact: (id) => (id === "jp.test_share" ? { year: 2010, value: 40 } : undefined),
    japanMaxAnnualChange: () => 5,
    japanUnit: () => "%",
    japanHasOtherValue: () => false,
    usValue: (id, year) =>
      id === "us.test_share" && year <= 2020 ? 10 + 2 * (year - 2000) : undefined,
    endYear: 2015,
    ...overrides,
  };
}

describe("波及ルールの設定", () => {
  it("既定は、検証済みのルールだけを、遅れの推定値を丸めた年と、データの強さで使う", () => {
    const [verified, unverified] = effectiveSpillover(
      [rule(), rule({ id: "us-jp.other", verified: false })],
      undefined,
    );
    expect(verified).toMatchObject({ enabled: true, lagYears: 2, strength: 0.5, custom: false });
    expect(unverified?.enabled).toBe(false);
  });

  it("架空波及の設定があれば、その遅れと強さを使う", () => {
    const [setting] = effectiveSpillover(
      [rule()],
      [{ id: "us-jp.test_share", enabled: true, lagYears: 5, strength: 1 }],
    );
    expect(setting).toMatchObject({ enabled: true, lagYears: 5, strength: 1, custom: true });
  });

  it("名前の違うアメリカの指標を対応させる", () => {
    expect(usCounterpart("jp.university_enrollment_rate")).toBe("us.college_enrollment_rate");
    expect(usCounterpart("jp.internet_users")).toBe("us.internet_users");
  });
});

describe("変化を運ぶ波及（JP(t) = JP(t−1) + 強さ × アメリカの遅れ年数前の変化）", () => {
  const settings = effectiveSpillover([rule()], undefined);

  it("日本の最後の実績の翌年から、アメリカの変化の強さ倍ずつ動く（種類は scenario）", () => {
    const values = spilloverValues(settings, inputs());
    expect(values.get(2010)).toBeUndefined();
    expect(values.get(2011)?.["jp.test_share"]).toStrictEqual({ value: 41, kind: "scenario" });
    expect(values.get(2015)?.["jp.test_share"]?.value).toBeCloseTo(45);
  });

  it("1年の変化は、日本の実績でいちばん大きかった1年の変化までにする（ルール5）", () => {
    const values = spilloverValues(
      effectiveSpillover(
        [rule()],
        [{ id: "us-jp.test_share", enabled: true, lagYears: 2, strength: 1 }],
      ),
      inputs({ japanMaxAnnualChange: () => 1.5 }),
    );
    expect(values.get(2011)?.["jp.test_share"]?.value).toBeCloseTo(41.5);
  });

  it("% の指標は 0〜100 に収める", () => {
    const values = spilloverValues(
      settings,
      inputs({ japanLastFact: () => ({ year: 2010, value: 99.5 }) }),
    );
    expect(values.get(2012)?.["jp.test_share"]?.value).toBe(100);
  });

  it("アメリカの値がない年で止める（推測で埋めない）", () => {
    const values = spilloverValues(settings, inputs({ endYear: 2030 }));
    expect(values.get(2022)?.["jp.test_share"]).toBeDefined();
    expect(values.get(2023)).toBeUndefined();
  });

  it("ほかの計算の値がある年から先は効かせない", () => {
    const values = spilloverValues(
      settings,
      inputs({ japanHasOtherValue: (_id, year) => year >= 2013 }),
    );
    expect(values.get(2012)).toBeDefined();
    expect(values.get(2013)).toBeUndefined();
  });

  it("無効にしたルールと、遅れが1年より短いルール（日本が先行）は使わない", () => {
    for (const setting of [
      { id: "us-jp.test_share", enabled: false, lagYears: 2, strength: 1 },
      { id: "us-jp.test_share", enabled: true, lagYears: 0, strength: 1 },
      { id: "us-jp.test_share", enabled: true, lagYears: -3, strength: 1 },
    ]) {
      expect(spilloverValues(effectiveSpillover([rule()], [setting]), inputs()).size).toBe(0);
    }
  });
});
