/**
 * テスト専用のデータ。実在の出来事・統計を表すものではない（架空のテスト用データ）。
 * パッケージの公開 API（index.ts）からは出さない。
 */
import type { EventCard } from "./event-card";
import type { IndicatorSeries } from "./indicator-series";
import type { InstitutionRuleTable } from "./institution-rule";
import type { CategoryShares, Allocation, SaveData } from "./save-data";
import type { Source } from "./source";
import type { SpilloverRule } from "./spillover-rule";

export function testSource(): Source {
  return {
    publisher: "テスト用の機関",
    title: "テスト用の資料",
    url: "https://example.org/fixture",
    accessedOn: "2026-12-04",
  };
}

export function testEventCard(overrides: Partial<EventCard> = {}): EventCard {
  return {
    id: "test-1995-fixture-event",
    date: "1995-01-17",
    layer: "local",
    place: "JP-28214",
    kind: "fact",
    title: "テスト用の架空の出来事",
    summary: "スキーマ検証のための架空のデータ。",
    effects: [],
    sources: [testSource()],
    status: "ok",
    ...overrides,
  };
}

export function testIndicatorSeries(overrides: Partial<IndicatorSeries> = {}): IndicatorSeries {
  return {
    id: "jp.test_indicator",
    place: "JP",
    unit: "テスト単位（年平均）",
    points: [
      { year: 2020, value: 1, kind: "fact" },
      { year: 2025, value: 2, kind: "fact" },
      { year: 2030, value: 3, kind: "projection" },
      { year: 2055, value: 4, kind: "extrapolation" },
    ],
    sources: [testSource()],
    ...overrides,
  };
}

export function testSpilloverRule(overrides: Partial<SpilloverRule> = {}): SpilloverRule {
  return {
    id: "us-jp.test_trend",
    from: "US",
    to: "JP",
    trend: "テスト用の傾向",
    lagYears: { estimate: 5, min: 3, max: 8 },
    strength: 0.5,
    affects: [{ layer: "country", indicator: "jp.test_indicator" }],
    evidence: [testSource()],
    verified: true,
    ...overrides,
  };
}

export function testInstitutionRule(
  overrides: Partial<InstitutionRuleTable> = {},
): InstitutionRuleTable {
  return {
    id: "jp.test_tax",
    place: "JP",
    category: "tax",
    title: "テスト用の税",
    paramUnits: { basic_deduction: "円/年", rates: "割合（課税所得は円/年）" },
    versions: [
      {
        effectiveFrom: "1989-04-01",
        params: {
          basic_deduction: 350_000,
          rates: [
            { upTo: 3_000_000, rate: 0.1 },
            { upTo: null, rate: 0.2 },
          ],
        },
        sources: [testSource()],
      },
      {
        effectiveFrom: "1995-01-01",
        effectiveUntil: "2007-04-01",
        params: { basic_deduction: 380_000 },
        sources: [testSource()],
      },
    ],
    ...overrides,
  };
}

/** 7分類のうち1つに全量を配分する。 */
export function allIn(category: keyof CategoryShares): CategoryShares {
  return {
    housing: 0,
    learning: 0,
    work: 0,
    family: 0,
    finance: 0,
    health: 0,
    community: 0,
    [category]: 100,
  };
}

export function testAllocation(): Allocation {
  return { time: allIn("work"), money: allIn("finance"), stamina: allIn("health") };
}

export function testSaveData(overrides: Partial<SaveData> = {}): SaveData {
  return {
    schemaVersion: 1,
    engineVersion: "0.0.0",
    dataVersion: "test",
    initial: {
      mode: "historical",
      futureScenario: "standard",
      birthYear: 1970,
      homePlace: "JP-28214",
      startYear: 1960,
      endYear: 2060,
    },
    seed: 42,
    choices: [
      { year: 1990, allocation: testAllocation() },
      { year: 1995, eventResponses: [{ eventId: "test-1995-fixture-event", optionId: "stay" }] },
    ],
    ...overrides,
  };
}
