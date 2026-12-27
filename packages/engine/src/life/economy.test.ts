import { describe, expect, it } from "vitest";
import { testContext, testLifeData } from "../test-helpers";
import { indicatorAt, livingCostBase } from "./economy";

const ctx = testContext({ data: testLifeData() });

describe("indicatorAt", () => {
  it("データのある年はデータの値（史実）", () => {
    expect(indicatorAt(ctx, "jp.nominal_wage_index", 2025, "growth")).toStrictEqual({
      value: 100,
      kind: "fact",
    });
  });

  it("最後の年より後は、直近10年の平均の伸びで延ばしたシナリオ", () => {
    const value = indicatorAt(ctx, "jp.nominal_wage_index", 2030, "growth");
    expect(value?.kind).toBe("scenario");
    expect(value?.value).toBeCloseTo(100 * 1.02 ** 5, 6);
  });

  it("水準で延ばすときは直近10年の平均", () => {
    expect(indicatorAt(ctx, "jp.unemployment_rate", 2040, "level")).toStrictEqual({
      value: 3,
      kind: "scenario",
    });
  });

  it("最初の年より前と、ない指標は値なし（推測しない）", () => {
    expect(indicatorAt(ctx, "jp.nominal_wage_index", 1965, "growth")).toBeUndefined();
    expect(indicatorAt(ctx, "jp.unknown", 2000, "growth")).toBeUndefined();
  });
});

describe("livingCostBase", () => {
  it("家計調査のある年：消費支出 ÷ √世帯人員 × 12（史実）", () => {
    expect(livingCostBase(ctx, 2010)).toStrictEqual({
      perEquivalentAdult: (300_000 / 2) * 12,
      kind: "fact",
      basis: ["jp.household_consumption", "jp.household_size"],
    });
  });

  it("前は消費者物価指数で戻し（extrapolation）、後は延ばす（scenario）", () => {
    const before = livingCostBase(ctx, 1990);
    expect(before?.kind).toBe("extrapolation");
    expect(before?.perEquivalentAdult).toBeCloseTo(1_800_000 * 1.01 ** -10, 4);
    const after = livingCostBase(ctx, 2035);
    expect(after?.kind).toBe("scenario");
    expect(after?.perEquivalentAdult).toBeCloseTo(1_800_000 * 1.01 ** 10, 4);
  });
});
