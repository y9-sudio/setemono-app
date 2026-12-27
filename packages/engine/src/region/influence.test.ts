import { INFLUENCE_TARGETS, type InfluenceLimits, type TownAction } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { createUnbornProtagonist } from "../core/state";
import type { ProtagonistState } from "../life/types";
import { testAllocation } from "../test-helpers";
import {
  applyInfluence,
  canTakeTownAction,
  deviationOf,
  influencedKind,
  NO_OFFSETS,
  roleStrengths,
  stepInfluence,
  type InfluenceOffsets,
} from "./influence";
import { INFLUENCE_PARAMS } from "./params";

const PLACE = "JP-28214";

/** 架空の上限（テスト用。実在の市の差ではない）。どの指標も1年に1、累計で10まで。 */
const LIMITS: InfluenceLimits = {
  id: "jp-28214.influence_limits",
  place: PLACE,
  title: "テスト用の架空の上限",
  cities: [],
  excluded: [],
  limits: INFLUENCE_TARGETS.map((target) => ({
    target,
    unit: target === "child_share" || target === "aging_rate" ? "ポイント" : "%",
    annual: 1,
    annualPeriod: [1980, 1990],
    cumulative: 10,
    cumulativePeriod: [1980, 2020],
    cumulativeCity: "架空市",
    sources: [{ sourceId: "test-source", accessedOn: "2026-12-27" }],
  })),
  note: "テスト用",
};

function person(overrides: Partial<ProtagonistState> = {}): ProtagonistState {
  return {
    ...createUnbornProtagonist(1970),
    stage: "working",
    abilities: { health: 80, study: 50, work: 100, influence: 100 },
    allocation: testAllocation("community"),
    ...overrides,
  };
}

const mayor = (townAction: TownAction, overrides: Partial<ProtagonistState> = {}) =>
  person({
    position: "mayor",
    townAction,
    // 時間と体力の両方を地域に向ける（全力）
    allocation: { ...testAllocation("community"), stamina: testAllocation("community").time },
    ...overrides,
  });

function run(protagonist: ProtagonistState, years: number, from = NO_OFFSETS): InfluenceOffsets {
  let offsets = from;
  for (let i = 0; i < years; i += 1) offsets = stepInfluence(offsets, protagonist, LIMITS);
  return offsets;
}

describe("ずれの計算（stepInfluence）", () => {
  it("働きかけなければ、どの立場でもずれは 0 のまま（ルール4）", () => {
    expect(run(mayor("none"), 50)).toStrictEqual(NO_OFFSETS);
  });

  it("市長が全力でも、1年の上限と累計の上限を超えない（ルール5）", () => {
    let offsets = NO_OFFSETS;
    for (let i = 0; i < 100; i += 1) {
      const next = stepInfluence(offsets, mayor("housing"), LIMITS);
      for (const target of INFLUENCE_TARGETS) {
        expect(Math.abs(next[target] - offsets[target])).toBeLessThanOrEqual(1);
        expect(Math.abs(next[target])).toBeLessThanOrEqual(10);
      }
      offsets = next;
    }
    expect(offsets.population).toBe(10);
    expect(offsets.land_price).toBeLessThan(0);
  });

  it("やめると毎年2%ずつ史実に戻る", () => {
    const before = { ...NO_OFFSETS, population: 5 };
    expect(run(mayor("none"), 1, before).population).toBeCloseTo(
      5 * (1 - INFLUENCE_PARAMS.returnRate),
    );
  });

  it("立場が上がるほど強く動かせる（住民 ＜ 役員 ＜ 市議 ＜ 市長）", () => {
    const changes = (["resident", "neighborhood_officer", "city_councilor", "mayor"] as const).map(
      (position) => run(mayor("children", { position }), 1).child_share,
    );
    expect(changes).toStrictEqual([...changes].sort((a, b) => a - b));
    expect(new Set(changes).size).toBe(4);
    expect(changes[3]).toBe(1);
  });

  it("上限のデータがなければ動かさない", () => {
    expect(stepInfluence(NO_OFFSETS, mayor("housing"), undefined)).toBe(NO_OFFSETS);
  });
});

describe("立場と働きかけ", () => {
  it("働きかけごとに、できる立場が決まっている", () => {
    expect(canTakeTownAction(person(), "children", PLACE)).toBe(true);
    expect(canTakeTownAction(person(), "housing", PLACE)).toBe(false);
    const developer = person({ business: { type: "developer", since: 2000 } });
    expect(canTakeTownAction(developer, "housing", PLACE)).toBe(true);
    expect(canTakeTownAction(person(), "none", PLACE)).toBe(true);
  });

  it("別の市に家を買うと地域の立場では動かせないが、商売の立場では動かせる", () => {
    const elsewhere = person({
      home: { purchase: { place: "JP-28202" } } as ProtagonistState["home"],
      business: { type: "shop_owner", since: 2000 },
    });
    expect(canTakeTownAction(elsewhere, "children", PLACE)).toBe(false);
    expect(canTakeTownAction(elsewhere, "commerce", PLACE)).toBe(true);
    expect(roleStrengths(elsewhere, PLACE).map((item) => item.role)).toStrictEqual(["shop_owner"]);
  });
});

describe("指標への反映（applyInfluence）", () => {
  const original = {
    "jp-28214.population": { value: 200_000, kind: "fact" },
    "jp-28214.households": { value: 80_000, kind: "projection" },
    "jp-28214.child_population_share": { value: 12, kind: "fact" },
    "jp-28214.working_age_share": { value: 60, kind: "fact" },
    "jp-28214.aging_rate": { value: 28, kind: "fact" },
    "jp-28214.test_other": { value: 7, kind: "fact" },
    "jp-28.population": { value: 5_000_000, kind: "fact" },
  } as const;

  it("ずれが 0 なら、値も種類ももとのまま", () => {
    const { indicators, base } = applyInfluence(original, PLACE, NO_OFFSETS, NO_OFFSETS);
    expect(indicators).toStrictEqual(original);
    expect(base).toStrictEqual({});
  });

  it("舞台の市の指標だけを動かし、もとの値を残す。年齢3区分の合計は変えない", () => {
    const offsets = { ...NO_OFFSETS, population: 5, child_share: 1, aging_rate: -0.5 };
    const { indicators, base } = applyInfluence(original, PLACE, offsets, NO_OFFSETS);
    expect(indicators["jp-28214.population"]).toStrictEqual({
      value: 210_000,
      kind: "counterfactual",
    });
    expect(indicators["jp-28214.households"]).toStrictEqual({ value: 84_000, kind: "scenario" });
    expect(indicators["jp-28.population"]).toBe(original["jp-28.population"]);
    expect(indicators["jp-28214.test_other"]).toBe(original["jp-28214.test_other"]);
    expect(base["jp-28214.population"]).toStrictEqual(original["jp-28214.population"]);
    const share = (name: string) => indicators[`jp-28214.${name}`]?.value ?? 0;
    expect(share("child_population_share")).toBe(13);
    expect(
      share("child_population_share") + share("working_age_share") + share("aging_rate"),
    ).toBeCloseTo(100);
  });

  it("丸めて同じ値になる小さなずれでは、種類を変えない", () => {
    const { indicators } = applyInfluence(
      original,
      PLACE,
      { ...NO_OFFSETS, population: 0.0001 },
      NO_OFFSETS,
    );
    expect(indicators["jp-28214.population"]).toBe(original["jp-28214.population"]);
  });

  it("地価の前年比は、ずれの伸びの分だけ変える（ずれが同じなら変えない）", () => {
    const change = {
      "jp-28214.residential_land_price_change": { value: 2, kind: "fact" },
    } as const;
    const grown = { ...NO_OFFSETS, land_price: 10 };
    const id = "jp-28214.residential_land_price_change";
    expect(applyInfluence(change, PLACE, grown, NO_OFFSETS).indicators[id]?.value).toBe(12.2);
    expect(applyInfluence(change, PLACE, grown, grown).indicators[id]).toBe(change[id]);
  });

  it("史実は改変に、推計・延長・シナリオはシナリオになる（ルール2）", () => {
    expect(influencedKind("fact")).toBe("counterfactual");
    expect(influencedKind("counterfactual")).toBe("counterfactual");
    for (const kind of ["projection", "extrapolation", "scenario"] as const) {
      expect(influencedKind(kind)).toBe("scenario");
    }
  });
});

describe("ずれ度（deviationOf）", () => {
  it("0 は史実のまま、全部の指標が上限なら 100（向きは問わない）", () => {
    expect(deviationOf(NO_OFFSETS, LIMITS)).toBe(0);
    const full = {
      population: 10,
      retail_sales: -10,
      land_price: 10,
      child_share: -10,
      aging_rate: 10,
    };
    expect(deviationOf(full, LIMITS)).toBe(100);
    expect(deviationOf({ ...NO_OFFSETS, population: 5 }, LIMITS)).toBeCloseTo(10);
  });
});
