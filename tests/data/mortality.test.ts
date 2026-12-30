/**
 * 2100年までの延長（P10）を実データで確かめる：死亡率の表、寿命の判定、亡くなった後の街、未来の地価。
 */
import {
  defaultAllocation,
  LAND_PRICE_TABLE_ID,
  LIFE_EVENT_IDS,
  mortalityRate,
  placeSeriesAt,
  runSimulation,
  survivalComparison,
  worldTrackOf,
  type SimulationContext,
  type YearRecord,
} from "@toki/engine";
import {
  findUnknownSourceIds,
  SourceRegistrySchema,
  type Allocation,
  type InitialConditions,
} from "@toki/schema";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DATA, loadAllWorldData } from "../support/load-data";

const data = loadAllWorldData();
const table = data.mortality?.[0];
const base: InitialConditions = {
  mode: "historical",
  futureScenario: "standard",
  birthYear: 1960,
  homePlace: "JP-28214",
  startYear: 1960,
  endYear: 2100,
};
const run = (
  seed: number,
  birthYear = 1960,
  choices: Parameters<typeof runSimulation>[0]["choices"] = [],
) => runSimulation({ initial: { ...base, birthYear }, seed, choices }, data);
const deathYearOf = (records: readonly YearRecord[]) =>
  records.at(-1)?.state.protagonist.deathYear ?? null;

/** 亡くなる年が 2090年より前のシード（亡くなった後の確認に使う）。 */
const sample = (() => {
  for (let seed = 1; ; seed += 1) {
    const records = run(seed);
    const deathYear = deathYearOf(records);
    if (deathYear !== null && deathYear < 2070) return { seed, records, deathYear };
  }
})();
const at = (records: readonly YearRecord[], year: number) => {
  const record = records.find((r) => r.year === year);
  if (record === undefined) throw new Error(`${String(year)}年の記録がありません`);
  return record;
};

describe("年齢別の死亡率（data/countries/jp/mortality.json）", () => {
  it("1985〜2100年が1年ずつそろい、史実・推計・延長を区別し、出典が台帳にある", () => {
    expect(table?.years[0]?.year).toBe(1985);
    expect(table?.years.at(-1)?.year).toBe(2100);
    expect(mortalityRate(table, 2025, 80)?.kind).toBe("fact");
    expect(mortalityRate(table, 2026, 80)?.kind).toBe("projection");
    expect(mortalityRate(table, 2071, 80)?.kind).toBe("extrapolation");
    expect(mortalityRate(table, 2100, 80)?.value).toBe(mortalityRate(table, 2070, 80)?.value);
    const registry = SourceRegistrySchema.parse(
      JSON.parse(readFileSync(path.join(DATA, "sources.json"), "utf-8")),
    );
    expect(findUnknownSourceIds(registry, table?.sources ?? [])).toStrictEqual([]);
  });

  it("年齢が上がるほど死亡率は上がる", () => {
    for (const row of table?.years ?? []) {
      row.rates.forEach((rate, i) => {
        if (i > 0)
          expect(rate, `${String(row.year)}年 ${String(i)}`).toBeGreaterThan(row.rates[i - 1] ?? 1);
      });
    }
  });
});

describe("寿命（65歳から毎年判定）", () => {
  it("既定の暮らしなら、65歳からの生き方は同じ年に生まれた人の統計とほぼ同じ", () => {
    for (const birthYear of [1960, 1980]) {
      const ages = Array.from({ length: 300 }, (_, i) => {
        const deathYear = deathYearOf(run(i + 1, birthYear));
        return deathYear === null ? Number.POSITIVE_INFINITY : deathYear - birthYear;
      });
      expect(Math.min(...ages)).toBeGreaterThanOrEqual(65);
      for (const age of [75, 85, 95]) {
        const share = (ages.filter((a) => a > age).length / ages.length) * 100;
        const expected = survivalComparison(table, birthYear, age)?.surviving ?? Number.NaN;
        // 300人の割合の誤差（標準偏差で約3ポイント）を見込む
        expect(
          Math.abs(share - expected),
          `${String(birthYear)}年生まれ ${String(age)}歳`,
        ).toBeLessThan(9);
      }
    }
    // 600人分の一生を計算するので、ほかの重い処理と重なると既定の5秒を超えることがある
  }, 30_000);

  it("健康に時間と体力を使うと長生きしやすい", () => {
    const shares = {
      housing: 10,
      learning: 0,
      work: 20,
      family: 10,
      finance: 10,
      health: 50,
      community: 0,
    };
    const none = {
      housing: 10,
      learning: 0,
      work: 70,
      family: 10,
      finance: 10,
      health: 0,
      community: 0,
    };
    const mean = (allocation: Allocation) => {
      const choices = Array.from({ length: 125 }, (_, i) => ({ year: 1976 + i, allocation }));
      const years = Array.from(
        { length: 80 },
        (_, i) => deathYearOf(run(i + 1, 1960, choices)) ?? 2101,
      );
      return years.reduce((sum, y) => sum + y, 0) / years.length;
    };
    const healthy = mean({ time: shares, money: shares, stamina: shares });
    expect(healthy).toBeGreaterThan(mean({ time: none, money: none, stamina: none }) + 3);
  });

  it("亡くなった年はふつうに暮らし、次の年からは配分も節目もお金もない", () => {
    const { records, deathYear } = sample;
    const last = at(records, deathYear);
    expect(last.state.protagonist.age).toBe(deathYear - 1960);
    expect(last.log.allocation).toStrictEqual(defaultAllocation(last.state.protagonist.stage));
    expect(last.log.events.map((event) => event.id)).toContain(LIFE_EVENT_IDS.death);
    for (const record of records.filter((r) => r.year > deathYear)) {
      expect(record.state.protagonist).toMatchObject({
        age: null,
        stage: "deceased",
        deathYear,
        money: null,
      });
      expect(record.log.allocation).toBeNull();
      expect(record.log.comparisons).toStrictEqual([]);
      expect(record.log.events.filter((event) => event.origin === "life")).toStrictEqual([]);
    }
    expect(records.at(-1)?.year).toBe(2100);
  });

  it("亡くなった後の配分は使わず、ほかの選択は例外にする", () => {
    const year = sample.deathYear + 1;
    const allocation = defaultAllocation("retired");
    if (allocation === null) throw new Error("既定の配分がありません");
    expect(run(sample.seed, 1960, [{ year, allocation }])).toStrictEqual(sample.records);
    expect(() => run(sample.seed, 1960, [{ year, townAction: "none" }])).toThrow("亡くなっている");
  });

  it("亡くなった後、街のずれは少しずつ小さくなる", () => {
    const { seed } = sample;
    const community = {
      housing: 10,
      learning: 0,
      work: 20,
      family: 10,
      finance: 10,
      health: 20,
      community: 30,
    };
    const allocation = { time: community, money: community, stamina: community };
    const choices = Array.from({ length: 125 }, (_, i) => ({
      year: 1976 + i,
      allocation,
      ...(i === 0 ? { townAction: "greenery" as const } : {}),
    }));
    const records = run(seed, 1960, choices);
    const deathYear = deathYearOf(records);
    if (deathYear === null) throw new Error("2100年まで生きるシードになりました");
    const deviations = records
      .filter((r) => r.year > deathYear + 1)
      .map((r) => r.state.region.deviation);
    expect(deviations.length).toBeGreaterThan(3);
    expect(deviations[0]).toBeGreaterThan(0);
    deviations.forEach((value, i) => {
      if (i > 0) expect(value).toBeLessThan(deviations[i - 1] ?? 0);
    });
  });
});

describe("未来の地価（20年で物価と同じ率に）", () => {
  const ctx: SimulationContext = { initial: base, seed: 1, data, lifeEventRules: [] };
  const price = (place: string, year: number) =>
    placeSeriesAt(ctx, LAND_PRICE_TABLE_ID, place, year)?.value ?? Number.NaN;
  const cpi = (year: number) =>
    worldTrackOf(ctx).layers.get(year)?.JP["jp.cpi"]?.value ?? Number.NaN;

  it("2045年からは、どの市区町村も物価と同じ率で動く", () => {
    for (const place of ["JP-28214", "JP-40132", "JP-10424"]) {
      expect(price(place, 2100) / price(place, 2045)).toBeCloseTo(cpi(2100) / cpi(2045), 6);
    }
  });

  it("直近の急な値上がりが何十年も続かない（福岡市博多区の2100年は、2025年の10倍より小さい）", () => {
    expect(price("JP-40132", 2100)).toBeLessThan(price("JP-40132", 2025) * 10);
    expect(price("JP-40132", 2027)).toBeGreaterThan(price("JP-40132", 2025) * 1.1);
  });
});
