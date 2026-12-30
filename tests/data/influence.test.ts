/**
 * 実データで街への影響（D8）を回す。
 * - 上限は周りの市の差から計算され、出典がある
 * - 働きかけなければ史実のまま。働きかけると翌年から舞台の市だけが変わる
 * - 商売の道と市長の決まり、家の値段とのつながり
 */
import {
  influenceLimitsOf,
  LIFE_EVENT_IDS,
  offsetsInYear,
  quoteBusinessMove,
  quoteHousePurchase,
  runSimulation,
  SimulationInputError,
  type SimulationContext,
  type YearRecord,
} from "@toki/engine";
import type { Allocation, HousePurchase, InitialConditions, TurnChoice } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { loadAllWorldData, loadInfluenceLimits } from "../support/load-data";

const data = loadAllWorldData();
const initial: InitialConditions = {
  mode: "historical",
  futureScenario: "standard",
  birthYear: 1970,
  homePlace: "JP-28214",
  startYear: 1960,
  endYear: 2100,
};
const ctx: SimulationContext = { initial, seed: 2, data, lifeEventRules: [] };
const run = (choices: TurnChoice[]) => runSimulation({ initial, seed: 2, choices }, data);

function at(records: readonly YearRecord[], year: number): YearRecord {
  const record = records.find((item) => item.year === year);
  if (record === undefined) throw new Error(`${year}年の記録がありません`);
  return record;
}

const zero = { housing: 0, learning: 0, work: 0, family: 0, finance: 0, health: 0, community: 0 };
const COMMUNITY: Allocation = {
  time: { ...zero, work: 30, community: 45, health: 25 },
  money: { ...zero, finance: 50, community: 50 },
  stamina: { ...zero, work: 30, community: 40, health: 30 },
};
const WORK: Allocation = {
  time: { ...zero, work: 55, learning: 20, health: 25 },
  money: { ...zero, finance: 100 },
  stamina: { ...zero, work: 50, learning: 10, health: 40 },
};
const every = (allocation: Allocation, from = 1988, to = 2034): TurnChoice[] =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ year: from + i, allocation }));
const edit = (choices: TurnChoice[], year: number, extra: Partial<TurnChoice>) =>
  choices.map((choice) => (choice.year === year ? { ...choice, ...extra } : choice));

/** 商売ができるようになった年から順に進める。 */
function businessPath(): { choices: TurnChoice[]; moves: { year: number; cost: number }[] } {
  let choices = every(WORK);
  const moves: { year: number; cost: number }[] = [];
  for (let year = 1990; year <= 2030; year += 1) {
    const records = run(choices);
    const stage = at(records, year).state.protagonist.stage;
    const before = at(records, year - 1).state;
    if (before.protagonist.business !== null) break;
    const quote = quoteBusinessMove(ctx, before, year, "open_shop", stage);
    if (quote.problems.length > 0) continue;
    choices = edit(choices, year, { businessMove: "open_shop" });
    moves.push({ year, cost: quote.cost ?? 0 });
  }
  return { choices, moves };
}

describe("動かせる範囲の上限のデータ", () => {
  it("6市の差から計算され、1年の上限は累計の上限より小さい。どの指標にも出典がある（ルール1・5）", () => {
    const limits = loadInfluenceLimits().find(({ place }) => place === "JP-28214");
    expect(limits?.cities).toHaveLength(6);
    for (const limit of limits?.limits ?? []) {
      expect(limit.annual, limit.target).toBeLessThan(limit.cumulative);
      expect(limit.sources.length, limit.target).toBeGreaterThan(0);
    }
  });
});

describe("街への働きかけ", () => {
  const plain = run(every(COMMUNITY));
  const acted = run(edit(every(COMMUNITY), 1995, { townAction: "children" }));

  it("働きかけなければ、全期間でずれ度 0・もとの値からの変更なし（ルール4）", () => {
    for (const record of plain) {
      expect(record.state.region.deviation).toBe(0);
      expect(record.state.region.base).toStrictEqual({});
    }
  });

  it("選んだ年の翌年から表れて続き、国と世界の指標は変わらない（D8）", () => {
    expect(at(acted, 1995).state.region).toStrictEqual(at(plain, 1995).state.region);
    expect(at(acted, 1996).state.region.offsets.child_share).toBeGreaterThan(0);
    expect(at(acted, 2010).state.region.deviation).toBeGreaterThan(
      at(acted, 1996).state.region.deviation,
    );
    for (const record of acted) {
      const same = at(plain, record.year).state;
      expect(record.state.world).toStrictEqual(same.world);
      expect(record.state.countries).toStrictEqual(same.countries);
    }
  });

  it("変わった指標は、史実なら改変・推計ならシナリオの種類になる（ルール2）", () => {
    const id = "jp-28214.population";
    const past = at(acted, 2020).state.region;
    expect(past.base[id]?.kind).toBe("fact");
    expect(past.indicators[id]?.kind).toBe("counterfactual");
    const future = at(acted, 2045).state.region;
    expect(future.base[id]?.kind).toBe("projection");
    expect(future.indicators[id]?.kind).toBe("scenario");
  });

  it("同じ選択なら同じ結果になる（ルール3）", () => {
    expect(run(edit(every(COMMUNITY), 1995, { townAction: "children" }))).toStrictEqual(acted);
  });

  it("立場でできない働きかけと、15歳より前の働きかけは受け付けない", () => {
    expect(() => run([{ year: 1995, townAction: "housing" }])).toThrow(SimulationInputError);
    expect(() => run([{ year: 1980, townAction: "children" }])).toThrow(SimulationInputError);
  });

  it("地価のずれは、宝塚市の家の値段にだけ反映する。前の年の状態での見積もりも同じ", () => {
    const records = run(edit(every(COMMUNITY), 1990, { townAction: "greenery" }));
    const before = at(records, 2009).state;
    const offset = at(records, 2010).state.region.offsets.land_price;
    expect(offset).toBeGreaterThan(0);
    expect(offsetsInYear(ctx, before, 2010)?.land_price).toBeCloseTo(offset, 10);
    const purchase = (place: string): HousePurchase => ({
      place,
      landArea: 150,
      floorArea: 100,
      structure: "wood",
      houseType: "general",
      downPayment: 5_000_000,
      loanProduct: "public_fixed",
      loanYears: 35,
    });
    const quote = (records_: readonly YearRecord[], place: string) =>
      JSON.stringify(quoteHousePurchase(ctx, at(records_, 2009).state, 2010, purchase(place)));
    expect(quote(records, "JP-28214")).not.toBe(quote(plain, "JP-28214"));
  });
});

describe("商売の道", () => {
  it("費用が貯金から出て商店主になり、商いの働きかけで小売が伸びる", () => {
    const { choices, moves } = businessPath();
    const [move] = moves;
    if (move === undefined) throw new Error("店を開ける年がありません");
    const records = run(edit(choices, move.year, { townAction: "none" }));
    expect(at(records, move.year).state.protagonist.business).toStrictEqual({
      type: "shop_owner",
      since: move.year,
    });
    const without = run(every(WORK));
    expect(at(records, move.year).state.protagonist.savings).toBeLessThan(
      at(without, move.year).state.protagonist.savings,
    );
    expect(move.cost).toBeGreaterThan(0);
    const next = run(edit(choices, move.year + 1, { townAction: "commerce" }));
    if (at(next, move.year + 1).state.protagonist.business !== null) {
      expect(at(next, move.year + 2).state.region.offsets.retail_sales).toBeGreaterThan(0);
    }
  });

  it("条件を満たさない動きは受け付けない（順番・仕事の力・貯金）", () => {
    expect(() => run([{ year: 1990, businessMove: "develop" }])).toThrow(SimulationInputError);
    expect(() => run([{ year: 1990, businessMove: "close" }])).toThrow(SimulationInputError);
  });
});

describe("市長", () => {
  it("市議会議員から市長になり、4年ごとの選挙がある。やめると住民に戻る", () => {
    let choices = every(COMMUNITY);
    let elected: number | undefined;
    for (let year = 1990; year <= 2034 && elected === undefined; year += 1) {
      const record = at(run(choices), year);
      const elections: string[] = [LIFE_EVENT_IDS.councilElection, LIFE_EVENT_IDS.mayorElection];
      const eventResponses = record.log.events
        .filter((event) => elections.includes(event.id))
        .map((event) => ({ eventId: event.id, optionId: "run" }));
      if (eventResponses.length > 0) choices = edit(choices, year, { eventResponses });
      if (at(run(choices), year).state.protagonist.position === "mayor") elected = year;
    }
    if (elected === undefined) throw new Error("このシードでは市長になれません");
    const records = run(choices);
    expect(at(records, elected).state.protagonist.mayorSince).toBe(elected);
    const term = at(records, elected + 4);
    expect(term.log.events.map((event) => event.id)).toContain(LIFE_EVENT_IDS.mayorReelection);
    const retired = run(
      edit(choices, elected + 4, {
        eventResponses: [{ eventId: LIFE_EVENT_IDS.mayorReelection, optionId: "retire" }],
      }),
    );
    expect(at(retired, elected + 4).state.protagonist).toMatchObject({
      position: "resident",
      mayorSince: null,
    });
  });

  it("上限のデータは舞台の市に結びつく", () => {
    expect(influenceLimitsOf(ctx)?.place).toBe("JP-28214");
  });
});
