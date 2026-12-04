/**
 * 決定論テスト用の入力。実在の出来事・統計を表すものではない（架空のテスト用データ）。
 */
import type { LifeEventRule, SimulationInput, WorldData } from "@toki/engine";
import type { CategoryShares, Allocation } from "@toki/schema";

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

function allocation(time: keyof CategoryShares): Allocation {
  return { time: allIn(time), money: allIn("finance"), stamina: allIn("health") };
}

export const fixtureData: WorldData = {
  version: "determinism-fixture",
  eventCards: [
    {
      id: "test-1995-fixture-event",
      date: "1995-01-17",
      layer: "local",
      place: "JP-28214",
      kind: "fact",
      title: "テスト用の架空の出来事",
      summary: "決定論テストのための架空のデータ。",
      effects: [],
      choices: {
        prompt: "どうする？",
        options: [
          { id: "stay", label: "残る" },
          { id: "move", label: "引っ越す" },
        ],
      },
      sources: [
        {
          publisher: "テスト用の機関",
          title: "テスト用の資料",
          url: "https://example.org/fixture",
          accessedOn: "2026-12-04",
        },
      ],
      status: "ok",
    },
  ],
};

/** 乱数を使う経路を通すための、架空の人生の節目。 */
export const fixtureLifeEventRules: readonly LifeEventRule[] = [
  { id: "test-life-a", probability: () => 0.3 },
  {
    id: "test-life-b",
    // 状態に応じて確率が変わる規則（その年に配分をしたかどうかで変わる）
    probability: (state) => (state.protagonist.allocation === null ? 0.1 : 0.6),
  },
];

export const fixtureInput: SimulationInput = {
  initial: {
    mode: "historical",
    futureScenario: "standard",
    birthYear: 1970,
    homePlace: "JP-28214",
    startYear: 1960,
    endYear: 2060,
  },
  seed: 20_261_204,
  choices: [
    { year: 1988, allocation: allocation("learning") },
    { year: 1992, allocation: allocation("work") },
    {
      year: 1995,
      allocation: allocation("family"),
      eventResponses: [{ eventId: "test-1995-fixture-event", optionId: "stay" }],
    },
    { year: 2010, allocation: allocation("community") },
  ],
};

export function withChoiceChangedAt1992(input: SimulationInput): SimulationInput {
  return {
    ...input,
    choices: input.choices.map((choice) =>
      choice.year === 1992 ? { year: 1992, allocation: allocation("housing") } : choice,
    ),
  };
}
