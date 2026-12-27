import { InitialConditionsSchema, type InitialConditions } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { firstShownYear, isWartime, startOptions, withBirthYear } from "./start";

const BASE: InitialConditions = {
  mode: "historical",
  futureScenario: "pessimistic",
  birthYear: 1980,
  homePlace: "JP-28214",
  startYear: 1960,
  endYear: 2100,
};

describe("生まれた年と始まりの年（P11）", () => {
  it("1959年までに生まれた人だけ、始まりの年を選べる（生まれた年より前は出さない）", () => {
    expect(startOptions(1920).map(({ year }) => year)).toStrictEqual([1920, 1947, 1960]);
    expect(startOptions(1947).map(({ year }) => year)).toStrictEqual([1947, 1960]);
    expect(startOptions(1959).map(({ year }) => year)).toStrictEqual([1959, 1960]);
    expect(startOptions(1960)).toHaveLength(1);
    expect(startOptions(2030)).toHaveLength(1);
  });

  it("計算は生まれた年か1960年の早いほうから。ほかの設定は変えない", () => {
    const early = withBirthYear(BASE, 1920, 1947);
    expect(early).toStrictEqual({ ...BASE, birthYear: 1920, startYear: 1920, playFromYear: 1947 });
    expect(InitialConditionsSchema.safeParse(early).success).toBe(true);
    // 生まれた年から選ぶときと、1960年以後の生まれに戻したときは、始まりの年を書かない
    expect(withBirthYear(early, 1920, 1920)).not.toHaveProperty("playFromYear");
    expect(withBirthYear(early, 2030)).toStrictEqual({ ...BASE, birthYear: 2030 });
  });

  it("最初に見せるのは15歳の年か、始まりの年の遅いほう", () => {
    expect(firstShownYear(withBirthYear(BASE, 1920))).toBe(1935);
    expect(firstShownYear(withBirthYear(BASE, 1920, 1960))).toBe(1960);
    expect(firstShownYear(withBirthYear(BASE, 1950, 1960))).toBe(1965);
    expect(firstShownYear(BASE)).toBe(1995);
  });

  it("戦争の時代は1937〜1945年", () => {
    expect([1936, 1937, 1945, 1946].map(isWartime)).toStrictEqual([false, true, true, false]);
  });
});
