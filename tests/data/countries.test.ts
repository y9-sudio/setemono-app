/**
 * 中国・韓国・ドイツ（P19）のテスト：未来の計算、日本の計算が変わらないこと、先行・遅れのデータ、出来事カード。
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  buildWorldTrack,
  OTHER_COUNTRIES,
  otherCountryIds,
  RATE_LIMITS,
  type OtherCountry,
  type WorldData,
} from "@toki/engine";
import {
  findUnknownSourceIds,
  LeadLagListSchema,
  SourceRegistrySchema,
  type InitialConditions,
} from "@toki/schema";
import { describe, expect, it } from "vitest";
import { DATA, loadAllWorldData } from "../support/load-data";

const data = loadAllWorldData();
const isOther = (place: string) => OTHER_COUNTRIES.some((country) => country === place);

function track(overrides: Partial<InitialConditions> = {}, world: WorldData = data) {
  return buildWorldTrack({
    initial: {
      mode: "historical",
      futureScenario: "standard",
      birthYear: 1980,
      homePlace: "JP-28214",
      startYear: 1960,
      endYear: 2100,
      ...overrides,
    },
    seed: 1,
    data: world,
    lifeEventRules: [],
  });
}

const SCENARIOS = ["optimistic", "standard", "pessimistic"] as const;
const PLAZA: Partial<InitialConditions> = {
  mode: "counterfactual",
  world: { branchPoints: [{ id: "no-plaza-accord", strength: 1 }] },
};

describe("中国・韓国・ドイツの未来", () => {
  const standard = track();
  const at = (t: typeof standard, year: number, country: OtherCountry, id: string) =>
    t.layers.get(year)?.[country][id];

  it("2025年までは史実、その先は人口が公式推計・経済がシナリオ（ルール2）", () => {
    for (const country of OTHER_COUNTRIES) {
      const ids = otherCountryIds(country);
      for (const id of [ids.gdp, ids.cpi, ids.unemployment, ids.population]) {
        expect(at(standard, 2025, country, id)?.kind, id).toBe("fact");
      }
      for (const id of [ids.gdp, ids.cpi, ids.unemployment]) {
        for (const year of [2026, 2060, 2100]) {
          expect(at(standard, year, country, id)?.kind, `${id}@${String(year)}`).toBe("scenario");
        }
      }
      expect(at(standard, 2026, country, ids.population)?.kind).toBe("projection");
    }
  });

  it.each(SCENARIOS)(
    "%s：成長率・物価上昇率・失業率がありえない範囲に出ない（ルール5）",
    (scenario) => {
      const t = track({ futureScenario: scenario });
      for (const country of OTHER_COUNTRIES) {
        const ids = otherCountryIds(country);
        const value = (year: number, id: string) => at(t, year, country, id)?.value ?? Number.NaN;
        const growth = (year: number, id: string) =>
          100 * Math.log(value(year, id) / value(year - 1, id));
        for (let year = 2026; year <= 2100; year += 1) {
          const label = `${country} ${String(year)}`;
          expect(growth(year, ids.gdp), label).toBeGreaterThan(-4);
          expect(growth(year, ids.gdp), label).toBeLessThan(7);
          expect(growth(year, ids.cpi), label).toBeGreaterThan(-2);
          expect(growth(year, ids.cpi), label).toBeLessThan(6);
          expect(value(year, ids.unemployment), label).toBeGreaterThanOrEqual(
            RATE_LIMITS.unemployment.min,
          );
          expect(value(year, ids.unemployment), label).toBeLessThan(12);
        }
      }
    },
  );

  it("日本・アメリカ・世界・街の計算は、3か国のデータがなくても同じ（日本に影響しない）", () => {
    const without: WorldData = {
      ...data,
      indicators: (data.indicators ?? []).filter((s) => !isOther(s.place)),
      projections: (data.projections ?? []).filter((p) => !isOther(p.series.place)),
    };
    for (const overrides of [
      {},
      { futureScenario: "pessimistic" },
      PLAZA,
    ] satisfies Partial<InitialConditions>[]) {
      const a = track(overrides);
      const b = track(overrides, without);
      expect(a.spillover).toStrictEqual(b.spillover);
      expect(a.region).toStrictEqual(b.region);
      for (const [year, layers] of a.layers) {
        const other = b.layers.get(year);
        expect([layers.JP, layers.US, layers.world]).toStrictEqual([
          other?.JP,
          other?.US,
          other?.world,
        ]);
        if (year > 2025) expect(other?.CN).toStrictEqual({});
      }
    }
  });

  it("改変世界モードでも、3か国の過去は史実のまま", () => {
    const plaza = track(PLAZA);
    for (const [year, layers] of plaza.layers) {
      for (const country of OTHER_COUNTRIES) {
        expect(layers[country]).toStrictEqual(standard.layers.get(year)?.[country]);
      }
    }
  });
});

describe("日本との先行・遅れ（data/comparisons/lead_lag.json）", () => {
  const { items } = LeadLagListSchema.parse(
    JSON.parse(readFileSync(path.join(DATA, "comparisons", "lead_lag.json"), "utf-8")) as unknown,
  );
  const registry = SourceRegistrySchema.parse(
    JSON.parse(readFileSync(path.join(DATA, "sources.json"), "utf-8")) as unknown,
  );

  it("3か国に5つずつあり、指標と出典がデータと台帳にある（ルール1）", () => {
    const ids = new Set((data.indicators ?? []).map(({ id }) => id));
    for (const country of OTHER_COUNTRIES) {
      expect(items.filter((item) => item.country === country)).toHaveLength(5);
    }
    for (const item of items) {
      expect(ids.has(item.japanIndicator) && ids.has(item.otherIndicator), item.trend).toBe(true);
      expect(findUnknownSourceIds(registry, item.sources)).toStrictEqual([]);
    }
  });

  it("「確かめられた」は波及ルールと同じ基準（幅10年以内・決定係数0.7以上・15年以上）", () => {
    for (const { lagYears, fit, comparedYears, verified, country, trend } of items) {
      const passes =
        lagYears.max - lagYears.min <= 10 &&
        fit >= 0.7 &&
        comparedYears.to - comparedYears.from + 1 >= 15 &&
        Math.abs(lagYears.estimate) < 40;
      expect(verified, `${country} ${trend}`).toBe(passes);
    }
  });

  it("高齢化は日本が韓国・中国より先行している", () => {
    for (const country of ["KR", "CN"]) {
      const aging = items.find((i) => i.country === country && i.trend === "高齢化率");
      expect(aging?.verified).toBe(true);
      expect(aging?.lagYears.max).toBeLessThan(0);
    }
  });
});

describe("海外の国の出来事カード", () => {
  it("中国・韓国・ドイツに5枚以上ずつあり、すべて出典つきの史実", () => {
    for (const country of OTHER_COUNTRIES) {
      const cards = data.eventCards.filter((card) => card.place === country);
      expect(cards.length, country).toBeGreaterThanOrEqual(5);
      for (const card of cards) {
        expect(card, card.id).toMatchObject({ kind: "fact", status: "ok", layer: "country" });
        expect(card.sources.length, card.id).toBeGreaterThan(0);
      }
    }
  });
});
