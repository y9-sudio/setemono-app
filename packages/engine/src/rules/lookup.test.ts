import type { InstitutionRuleTable } from "@toki/schema";
import { describe, expect, it } from "vitest";
import {
  bracketAmount,
  findVersion,
  indexRules,
  progressiveTax,
  referenceDate,
  ruleForYear,
  RULES_FACT_THROUGH_YEAR,
} from "./lookup";

/** テスト用の架空の制度（実在の制度を表すものではない）。 */
const table: InstitutionRuleTable = {
  id: "jp.test_rule",
  place: "JP",
  category: "other",
  title: "テスト用の架空の制度",
  paramUnits: { rate: "割合" },
  versions: [
    {
      effectiveFrom: "2000-04-01",
      effectiveUntil: "2005-04-01",
      params: { rate: 0.1 },
      sources: [{ sourceId: "test-source", accessedOn: "2026-12-06" }],
    },
    {
      effectiveFrom: "2010-10-01",
      params: { rate: 0.2 },
      sources: [{ sourceId: "test-source", accessedOn: "2026-12-06" }],
    },
  ],
};

describe("findVersion", () => {
  it("その日に有効な版を返し、最初の版の前と失効後の空白は undefined", () => {
    expect(findVersion(table, "1999-12-31")).toBeUndefined();
    expect(findVersion(table, "2000-04-01")?.params.rate).toBe(0.1);
    expect(findVersion(table, "2005-03-31")?.params.rate).toBe(0.1);
    expect(findVersion(table, "2005-04-01")).toBeUndefined();
    expect(findVersion(table, "2010-09-30")).toBeUndefined();
    expect(findVersion(table, "2010-10-01")?.params.rate).toBe(0.2);
  });
});

describe("ruleForYear", () => {
  const rules = indexRules([table]);

  it("7月1日に有効な版で1年分を計算する", () => {
    expect(referenceDate(2010)).toBe("2010-07-01");
    expect(ruleForYear(rules, "jp.test_rule", 2010)).toBeUndefined(); // 10月からの版は翌年から
    expect(ruleForYear(rules, "jp.test_rule", 2011)?.effectiveFrom).toBe("2010-10-01");
  });

  it("史実として使う最後の年より後は、最後の版を延ばしたシナリオにする", () => {
    expect(ruleForYear(rules, "jp.test_rule", RULES_FACT_THROUGH_YEAR)?.kind).toBe("fact");
    expect(ruleForYear(rules, "jp.test_rule", RULES_FACT_THROUGH_YEAR + 1)?.kind).toBe("scenario");
  });

  it("制度データがない制度・年は undefined（推測で埋めない）", () => {
    expect(ruleForYear(rules, "jp.unknown_rule", 2020)).toBeUndefined();
    expect(ruleForYear(rules, "jp.test_rule", 2007)).toBeUndefined();
  });
});

describe("progressiveTax", () => {
  const brackets = [
    { upTo: 1_000_000, rate: 0.1 },
    { upTo: 3_000_000, rate: 0.2 },
    { upTo: null, rate: 0.3 },
  ];

  it("各段の幅に、その段の税率をかけて足す", () => {
    expect(progressiveTax(brackets, 0)).toBe(0);
    expect(progressiveTax(brackets, 500_000)).toBeCloseTo(50_000);
    expect(progressiveTax(brackets, 1_000_000)).toBeCloseTo(100_000);
    expect(progressiveTax(brackets, 2_000_000)).toBeCloseTo(300_000);
    expect(progressiveTax(brackets, 5_000_000)).toBeCloseTo(100_000 + 400_000 + 600_000);
  });
});

describe("bracketAmount", () => {
  const brackets = [
    { upTo: 1_000_000, rate: 0, amount: 500_000 },
    { upTo: 2_000_000, rate: 0.3, amount: 200_000 },
    { upTo: null, rate: 0, amount: 800_000 },
  ];

  it("x を含む段の rate × x + amount（上限の値はその段に含む）", () => {
    expect(bracketAmount(brackets, 800_000)).toBe(500_000);
    expect(bracketAmount(brackets, 1_000_000)).toBe(500_000);
    expect(bracketAmount(brackets, 1_500_000)).toBeCloseTo(650_000);
    expect(bracketAmount(brackets, 9_000_000)).toBe(800_000);
  });
});
