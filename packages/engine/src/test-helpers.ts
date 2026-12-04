/**
 * engine の単体テスト用のデータ。実在の出来事を表すものではない（架空のテスト用データ）。
 * パッケージの公開 API（index.ts）からは出さない。
 */
import type { Allocation, CategoryShares, EventCard, InitialConditions } from "@toki/schema";
import type { SimulationContext } from "./core/context";

export function testInitial(overrides: Partial<InitialConditions> = {}): InitialConditions {
  return {
    mode: "historical",
    futureScenario: "standard",
    birthYear: 1970,
    homePlace: "JP-28214",
    startYear: 1960,
    endYear: 2060,
    ...overrides,
  };
}

export function testCard(overrides: Partial<EventCard> = {}): EventCard {
  return {
    id: "test-event",
    date: "1995",
    layer: "local",
    place: "JP-28214",
    kind: "fact",
    title: "テスト用の架空の出来事",
    summary: "エンジンの単体テストのための架空のデータ。",
    effects: [],
    sources: [
      {
        publisher: "テスト用の機関",
        title: "テスト用の資料",
        url: "https://example.org/fixture",
        accessedOn: "2026-12-04",
      },
    ],
    status: "ok",
    ...overrides,
  };
}

export function testContext(overrides: Partial<SimulationContext> = {}): SimulationContext {
  return {
    initial: testInitial(),
    seed: 1,
    data: { version: "test", eventCards: [] },
    lifeEventRules: [],
    ...overrides,
  };
}

function allIn(category: keyof CategoryShares): CategoryShares {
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

export function testAllocation(category: keyof CategoryShares = "work"): Allocation {
  return { time: allIn(category), money: allIn("finance"), stamina: allIn("health") };
}
