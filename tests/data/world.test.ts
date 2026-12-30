/**
 * 世界の計算（P7）のテスト：未来シナリオ3本、改変世界モード、波及、地域の未来。リポジトリの data/ 一式で動かす。
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  buildWorldTrack,
  type LayerName,
  RATE_LIMITS,
  runSimulation,
  type SimulationContext,
  type SimulationInput,
} from "@toki/engine";
import {
  findUnknownSourceIds,
  SourceRegistrySchema,
  type InitialConditions,
  type WorldSettings,
} from "@toki/schema";
import { describe, expect, it } from "vitest";
import { DATA, loadAllWorldData, projectionFiles } from "../support/load-data";

const data = loadAllWorldData();
const registry = SourceRegistrySchema.parse(
  JSON.parse(readFileSync(path.join(DATA, "sources.json"), "utf-8")) as unknown,
);

function initial(overrides: Partial<InitialConditions> = {}): InitialConditions {
  return {
    mode: "historical",
    futureScenario: "standard",
    birthYear: 1980,
    homePlace: "JP-28214",
    startYear: 1960,
    endYear: 2100,
    ...overrides,
  };
}

function track(overrides: Partial<InitialConditions> = {}) {
  const ctx: SimulationContext = { initial: initial(overrides), seed: 1, data, lifeEventRules: [] };
  return buildWorldTrack(ctx);
}

function counterfactual(world: WorldSettings) {
  return track({ mode: "counterfactual", world });
}

const jp = (t: ReturnType<typeof track>, year: number, id: string) => t.layers.get(year)?.JP[id];

describe("データ（公式の将来推計・未来シナリオ・分岐点）", () => {
  it("将来推計のファイルがあり、出典IDがすべて台帳にある（ルール1）", () => {
    expect(projectionFiles().length).toBeGreaterThanOrEqual(15);
    const refs = (data.projections ?? []).flatMap((p) => p.series.sources);
    expect(findUnknownSourceIds(registry, refs)).toStrictEqual([]);
  });

  it("未来シナリオは楽観・標準・悲観の3本", () => {
    expect((data.scenarios ?? []).map((s) => s.id).sort()).toStrictEqual([
      "optimistic",
      "pessimistic",
      "standard",
    ]);
  });

  it("分岐点はすべて、出典つきの事実カードとつながっている", () => {
    const cards = new Set(data.eventCards.map((card) => card.id));
    for (const point of data.branchPoints ?? [])
      expect(cards.has(point.eventCardId), point.id).toBe(true);
  });
});

describe("史実モード：過去は史実のまま、未来は推計とシナリオ", () => {
  const standard = track();

  it("史実の点はすべてデータの値のまま（D8：過去の世界・国レベルは固定）", () => {
    for (const series of data.indicators ?? []) {
      if (series.place.includes("-")) continue;
      // このトラックは1960年から。前史の点（P11）は計算の期間の外
      for (const point of series.points.filter((p) => p.kind === "fact" && p.year >= 1960)) {
        const layer = series.place === "WORLD" ? "world" : (series.place as LayerName);
        expect(
          standard.layers.get(point.year)?.[layer][series.id],
          `${series.id}@${point.year}`,
        ).toStrictEqual({
          value: point.value,
          kind: "fact",
        });
      }
    }
  });

  it("未来の人口は公式推計（projection）、経済はシナリオ（scenario）。史実（fact）と混ざらない（ルール2）", () => {
    expect(jp(standard, 2040, "jp.population")?.kind).toBe("projection");
    for (const id of [
      "jp.real_gdp",
      "jp.cpi",
      "jp.unemployment_rate",
      "jp.nominal_wage_index",
      "jp.usd_jpy",
    ]) {
      expect(jp(standard, 2040, id)?.kind, id).toBe("scenario");
    }
    expect(standard.layers.get(2040)?.US["us.population"]?.kind).toBe("projection");
    expect(standard.macroDataEndYear).toBe(2025);
    expect(standard.branchYear).toBeNull();
  });

  it("シナリオで未来が分かれる（人口：楽観 ＞ 標準 ＞ 悲観）", () => {
    const pop = (scenario: InitialConditions["futureScenario"]) =>
      jp(track({ futureScenario: scenario }), 2060, "jp.population")?.value ?? Number.NaN;
    expect(pop("optimistic")).toBeGreaterThan(pop("standard"));
    expect(pop("standard")).toBeGreaterThan(pop("pessimistic"));
    const gdp = (scenario: InitialConditions["futureScenario"]) =>
      jp(track({ futureScenario: scenario }), 2060, "jp.real_gdp")?.value ?? Number.NaN;
    expect(gdp("optimistic")).toBeGreaterThan(gdp("standard"));
    expect(gdp("standard")).toBeGreaterThan(gdp("pessimistic"));
  });

  it("未来の失業率・物価・金利は、ありえない範囲に出ない（ルール5）", () => {
    for (const scenario of ["optimistic", "standard", "pessimistic"] as const) {
      const t = track({ futureScenario: scenario });
      for (let year = 2026; year <= 2100; year += 1) {
        const unemployment = jp(t, year, "jp.unemployment_rate")?.value ?? Number.NaN;
        expect(unemployment).toBeGreaterThanOrEqual(RATE_LIMITS.unemployment.min);
        expect(unemployment).toBeLessThanOrEqual(RATE_LIMITS.unemployment.max);
        const cpiNow = jp(t, year, "jp.cpi")?.value ?? Number.NaN;
        const cpiBefore = jp(t, year - 1, "jp.cpi")?.value ?? Number.NaN;
        expect(Math.abs(Math.log(cpiNow / cpiBefore))).toBeLessThan(0.1);
        expect(jp(t, year, "jp.basic_discount_rate")?.value).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("波及：検証済みのルールで、日本の指標の未来を計算する（scenario）", () => {
    const value = standard.spillover.get(2030)?.["jp.services_employment_share"];
    expect(value?.kind).toBe("scenario");
    const off = track({
      world: {
        spillover: [
          { id: "us-jp.services_employment_share", enabled: false, lagYears: 10, strength: 0.5 },
        ],
      },
    });
    expect(off.spillover.get(2030)?.["jp.services_employment_share"]).toBeUndefined();
    const fast = track({
      world: {
        spillover: [
          { id: "us-jp.services_employment_share", enabled: true, lagYears: 3, strength: 1 },
        ],
      },
    });
    expect(fast.spillover.get(2026)?.["jp.services_employment_share"]).toBeDefined();
  });

  it("舞台の市区町村の未来は、地域別の推計（2050年まで）と、その延長（extrapolation）", () => {
    const projection = (data.projections ?? []).find(
      (p) => p.baseIndicator === "jp-28214.population" && p.variant === "medium",
    );
    const point2030 = projection?.series.points.find((p) => p.year === 2030);
    expect(standard.region.get(2030)?.["jp-28214.population"]).toStrictEqual({
      value: point2030?.value,
      kind: "projection",
    });
    expect(standard.region.get(2060)?.["jp-28214.population"]?.kind).toBe("extrapolation");
    // 推計のない年は埋めない（ルール1）
    expect(standard.region.get(2031)).toBeUndefined();
    // 日本のシナリオが中位でないときは、全国の推計の差で直した値（scenario）
    expect(
      track({ futureScenario: "optimistic" }).region.get(2030)?.["jp-28214.population"]?.kind,
    ).toBe("scenario");
  });
});

describe("改変世界モード", () => {
  const standard = track();

  it("強さ 0 の分岐点なら、値は史実モードと同じ", () => {
    const zero = counterfactual({ branchPoints: [{ id: "no-plaza-accord", strength: 0 }] });
    for (const year of [1986, 1990, 2010, 2040]) {
      for (const id of [
        "jp.real_gdp",
        "jp.cpi",
        "jp.unemployment_rate",
        "jp.usd_jpy",
        "jp.basic_discount_rate",
      ]) {
        expect(jp(zero, year, id)?.value, `${id}@${year}`).toBeCloseTo(
          jp(standard, year, id)?.value ?? Number.NaN,
          6,
        );
      }
    }
  });

  it("分岐の前の年は史実のまま、分岐した年から先は改変（counterfactual）", () => {
    const plaza = counterfactual({ branchPoints: [{ id: "no-plaza-accord", strength: 1 }] });
    expect(plaza.branchYear).toBe(1986);
    expect(jp(plaza, 1985, "jp.usd_jpy")).toStrictEqual(jp(standard, 1985, "jp.usd_jpy"));
    expect(jp(plaza, 1986, "jp.usd_jpy")?.kind).toBe("counterfactual");
    expect(jp(plaza, 1987, "jp.usd_jpy")?.value).toBeCloseTo(
      jp(standard, 1985, "jp.usd_jpy")?.value ?? 0,
    );
    // 円安のままなら、物価は史実より高い
    expect(jp(plaza, 1990, "jp.cpi")?.value).toBeGreaterThan(
      jp(standard, 1990, "jp.cpi")?.value ?? 0,
    );
    // 人口は改変しない
    expect(jp(plaza, 1990, "jp.population")).toStrictEqual(jp(standard, 1990, "jp.population"));
  });

  it("石油危機がない世界では、1974年の日本の物価上昇は史実より小さく、値は暴れない", () => {
    const oil = counterfactual({ branchPoints: [{ id: "no-first-oil-shock", strength: 1 }] });
    const inflation = (t: ReturnType<typeof track>, year: number) =>
      100 * Math.log((jp(t, year, "jp.cpi")?.value ?? 0) / (jp(t, year - 1, "jp.cpi")?.value ?? 1));
    expect(inflation(oil, 1974)).toBeLessThan(inflation(standard, 1974) - 5);
    for (let year = 1974; year <= 2100; year += 1) {
      expect(Math.abs(inflation(oil, year)), String(year)).toBeLessThan(25);
      const unemployment = jp(oil, year, "jp.unemployment_rate")?.value ?? Number.NaN;
      expect(unemployment).toBeLessThanOrEqual(RATE_LIMITS.unemployment.max);
    }
  });

  it("政策金利の書き換えは、書き換えた年にその値になる", () => {
    const edited = counterfactual({
      inputEdits: [{ kind: "set_level", input: "jp_policy_rate", from: 1990, to: 1992, value: 2 }],
    });
    expect(edited.branchYear).toBe(1990);
    expect(jp(edited, 1991, "jp.basic_discount_rate")?.value).toBeCloseTo(2);
    expect(jp(edited, 1991, "jp.basic_discount_rate")?.kind).toBe("counterfactual");
  });

  it("どの分岐点も、2100年まで計算できる", () => {
    for (const point of data.branchPoints ?? []) {
      const t = counterfactual({ branchPoints: [{ id: point.id, strength: 1 }] });
      expect(t.branchYear, point.id).toBe(point.year);
      expect(Number.isFinite(jp(t, 2100, "jp.real_gdp")?.value), point.id).toBe(true);
    }
  });
});

describe("通しのシミュレーション", () => {
  const input = (world?: WorldSettings): SimulationInput => ({
    initial: initial(world === undefined ? {} : { mode: "counterfactual", world }),
    seed: 7,
    choices: [],
  });

  it("同じ条件なら同じ結果（ルール3）", () => {
    const world = { branchPoints: [{ id: "no-plaza-accord", strength: 0.6 }] };
    expect(runSimulation(input(world), data)).toStrictEqual(
      runSimulation(input(world), loadAllWorldData()),
    );
  });

  it("改変世界の値が主人公の暮らし（賃金）に届く", () => {
    const base = runSimulation(input(), data);
    const plaza = runSimulation(
      input({ branchPoints: [{ id: "no-plaza-accord", strength: 1 }] }),
      data,
    );
    const at = (records: typeof base, year: number) => records.find((r) => r.year === year)?.state;
    expect(at(plaza, 1985)).toStrictEqual(at(base, 1985));
    expect(at(plaza, 2010)?.countries.JP.indicators["jp.nominal_wage_index"]?.kind).toBe(
      "counterfactual",
    );
    expect(at(plaza, 2010)?.protagonist.savings).not.toBe(at(base, 2010)?.protagonist.savings);
  });
});
