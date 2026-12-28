/**
 * 実データで、生年を1920〜2030年に広げた主人公を回す（P11）。
 * - どの生年・どの始まりの年でも、2100年まで計算できて、同じ入力なら同じ結果になる（ルール3）
 * - 1946年まではお金を「データなし」とし、1947年を貯金0円から始める
 * - 始まりの年より前の進路は、その時代の統計の割合に近い（多くのシードで確かめる）
 */
import {
  highSchoolRate,
  isHighSchoolChoiceYear,
  LIFE_EVENT_IDS,
  LIFE_EVENT_RULES,
  livingCostBase,
  runSimulation,
  type SimulationContext,
  type SimulationInput,
  type YearRecord,
} from "@toki/engine";
import { MVP_LIMITS } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { loadAllWorldData } from "../support/load-data";

const data = loadAllWorldData();

function input(birthYear: number, playFromYear?: number, seed = 1, endYear = 2100) {
  return {
    initial: {
      mode: "historical",
      futureScenario: "standard",
      birthYear,
      homePlace: "JP-28214",
      startYear: Math.min(birthYear, MVP_LIMITS.startYear),
      ...(playFromYear === undefined ? {} : { playFromYear }),
      endYear,
    },
    seed,
    choices: [],
  } satisfies SimulationInput;
}

function contextOf(simulation: SimulationInput): SimulationContext {
  return {
    initial: simulation.initial,
    seed: simulation.seed,
    data,
    lifeEventRules: LIFE_EVENT_RULES,
  };
}

function at(records: readonly YearRecord[], year: number): YearRecord {
  const record = records.find((r) => r.year === year);
  if (record === undefined) throw new Error(`${year}年の記録がありません`);
  return record;
}

describe.each([
  [1920, undefined],
  [1920, 1947],
  [1925, 1960],
  [1932, undefined],
  [1945, 1960],
  [1959, undefined],
  [2001, undefined],
  [2015, undefined],
  [2030, undefined],
])("%i年生まれ（始まりの年：%s）を2100年まで計算する", (birthYear, playFromYear) => {
  const simulation = input(birthYear, playFromYear);
  const records = runSimulation(simulation, data);

  it("全年を計算でき、同じ入力なら完全に一致し、数値はすべて有限", () => {
    expect(records[0]?.year).toBe(Math.min(birthYear, 1960));
    expect(records.at(-1)?.year).toBe(2100);
    const text = JSON.stringify(records);
    expect(JSON.stringify(runSimulation(simulation, data))).toBe(text);
    expect(text).not.toContain("null,null,null,null"); // NaN・Infinity は JSON で null になる
    for (const { state } of records) {
      expect(Number.isFinite(state.protagonist.savings)).toBe(true);
      expect(Number.isFinite(state.protagonist.pension.indexedPayBefore2003)).toBe(true);
    }
  });

  it("働いている年は、1946年まではお金のデータなし、1947年からは給与と生活費を計算できる", () => {
    for (const { year, state } of records) {
      const { money, savings, stage } = state.protagonist;
      if (year < MVP_LIMITS.moneyFromYear) {
        expect(savings, `${year}`).toBe(0);
        if (money !== null) {
          expect(money.gross.status).toBe("no_data");
          expect(money.livingCost.status).toBe("no_data");
        }
      } else if (stage === "working" && money !== null) {
        expect(money.gross.status, `${year}`).toBe("ok");
        expect(money.livingCost.status, `${year}`).toBe("ok");
        // 1969年までの賃金は、範囲の違う統計でつないだ推計
        if (year < 1970) expect(money.gross.kind).toBe("extrapolation");
        if (year <= 2025) expect(money.livingCost.kind).toBe("fact");
      }
    }
  });

  it("引退した後の年金は、基礎年金の始まった1986年から計算できる", () => {
    for (const { year, state } of records) {
      const { money, stage } = state.protagonist;
      if (stage !== "retired" || money === null) continue;
      expect(money.pensionBasic.status, `${year}`).toBe(year < 1986 ? "no_data" : "ok");
    }
  });
});

describe("15歳の進路（高校進学率が9割に届かない年だけ）", () => {
  const ctx = contextOf(input(1920));

  it("1973年までは選び、1974年からは選ばない", () => {
    for (const year of [1935, 1949, 1950, 1960, 1973])
      expect(isHighSchoolChoiceYear(ctx, year), `${year}`).toBe(true);
    for (const year of [1974, 1980, 2010, 2025, 2045])
      expect(isHighSchoolChoiceYear(ctx, year), `${year}`).toBe(false);
  });

  it("就職を選ぶと中学卒の年収で働き、18歳の進路は出ない", () => {
    const base = input(1945, undefined, 1, 1975);
    const records = runSimulation(
      {
        ...base,
        choices: [
          {
            year: 1960,
            eventResponses: [{ eventId: LIFE_EVENT_IDS.highSchool, optionId: "work" }],
          },
        ],
      },
      data,
    );
    expect(at(records, 1960).state.protagonist).toMatchObject({
      stage: "working",
      education: "junior_high",
      path: "work",
    });
    expect(at(records, 1960).log.comparisons.map((c) => c.metric)).toContain("15歳で進学");
    const at18 = at(records, 1963);
    expect(at18.log.events.map((e) => e.id)).not.toContain(LIFE_EVENT_IDS.careerPath);
    expect(at18.state.protagonist.education).toBe("junior_high");
  });

  it("始まりの年より前の選択は受け付けない", () => {
    const base = input(1930, 1960);
    const choice = {
      year: 1945,
      eventResponses: [{ eventId: LIFE_EVENT_IDS.highSchool, optionId: "work" }],
    };
    expect(() => runSimulation({ ...base, choices: [choice] }, data)).toThrow("始まりの年");
  });
});

describe("始まりの年より前の進路は、同じ年代に生まれた人の割合に近い", () => {
  it.each([1920, 1930, 1940])("%i年生まれ（400通りのシード）", (birthYear) => {
    let continued = 0;
    let higher = 0;
    const runs = 400;
    for (let seed = 1; seed <= runs; seed += 1) {
      const records = runSimulation(input(birthYear, 1960, seed, 1960), data);
      if (at(records, birthYear + 15).state.protagonist.stage === "high_school") continued += 1;
      if (at(records, birthYear + 18).state.protagonist.stage === "university") higher += 1;
    }
    const ctx = contextOf(input(birthYear, 1960));
    const expected = highSchoolRate(ctx, birthYear)?.value ?? Number.NaN;
    expect(Math.abs((100 * continued) / runs - expected)).toBeLessThan(8);
    // 1920〜1940年生まれで高等教育に進んだ人は1割前後（1990年の国勢調査）
    expect((100 * higher) / runs).toBeGreaterThan(4);
    expect((100 * higher) / runs).toBeLessThan(20);
  });
});

describe("前史から始める主人公と、街・改変世界", () => {
  it("市議会議員の選挙は、宝塚市が生まれた1954年から", () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      for (const { year, log } of runSimulation(input(1920, undefined, seed, 1990), data)) {
        if (log.events.some(({ id }) => id === LIFE_EVENT_IDS.councilElection)) {
          expect(year).toBeGreaterThanOrEqual(1954);
        }
      }
    }
  });

  it("改変世界モードでも計算でき、分岐点の前の年は史実のまま", () => {
    const base = input(1925);
    const point = (data.branchPoints ?? [])[0];
    if (point === undefined) throw new Error("分岐点がありません");
    const changed = runSimulation(
      {
        ...base,
        initial: {
          ...base.initial,
          mode: "counterfactual",
          world: { branchPoints: [{ id: point.id, strength: 1 }] },
        },
      },
      data,
    );
    const history = runSimulation(base, data);
    const before = point.year - 1;
    expect(at(changed, before).state.countries).toStrictEqual(at(history, before).state.countries);
    expect(at(changed, point.year + 3).state.countries).not.toStrictEqual(
      at(history, point.year + 3).state.countries,
    );
  });
});

describe("前史の生活費と賃金", () => {
  const ctx = contextOf(input(1920));

  it("家計調査の範囲が変わる年のつなぎ目で、生活費が大きくとばない", () => {
    for (const [before, after] of [
      [1962, 1963],
      [1999, 2000],
    ] as const) {
      const a = livingCostBase(ctx, before)?.perEquivalentAdult ?? 0;
      const b = livingCostBase(ctx, after)?.perEquivalentAdult ?? 0;
      expect(b / a, `${before}→${after}`).toBeGreaterThan(0.95);
      expect(b / a, `${before}→${after}`).toBeLessThan(1.3);
    }
    expect(livingCostBase(ctx, 1946)).toBeUndefined();
  });
});
