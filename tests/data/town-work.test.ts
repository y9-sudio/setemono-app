import {
  buildWorldTrack,
  exportFactor,
  jobPayFactor,
  LIFE_EVENT_IDS,
  LIFE_EVENT_RULES,
  overseasImpactAt,
  residenceOf,
  runSimulation,
  townOverseasChange,
  townUnemploymentRatio,
  unemploymentIn,
  type SimulationContext,
} from "@toki/engine";
import type { InitialConditions } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { loadAllWorldData } from "../support/load-data";

/** 海外の動きと失業率が、街と仕事に届く計算（P21）を、本物のデータで確かめる。 */

const data = loadAllWorldData();
const context = (change: Partial<InitialConditions> = {}): SimulationContext => ({
  initial: {
    mode: "historical",
    futureScenario: "standard",
    birthYear: 1980,
    homePlace: "JP-28214",
    startYear: 1960,
    endYear: 2060,
    ...change,
  },
  seed: 1,
  data,
  lifeEventRules: LIFE_EVENT_RULES,
});
const whatIf = (id: string, homePlace = "JP-28214"): SimulationContext =>
  context({ homePlace, mode: "counterfactual", world: { branchPoints: [{ id, strength: 1 }] } });
const table = (id: string) => data.placeTables?.find((candidate) => candidate.id === id);
const places = Object.keys(table("jp.census_unemployment_rate_by_municipality")?.places ?? {});
const rate = (ctx: SimulationContext, year: number, industry?: "manufacturing" | "other") =>
  unemploymentIn(ctx, ctx.initial.homePlace, year, industry)?.value ?? Number.NaN;
const national = (ctx: SimulationContext, year: number) =>
  buildWorldTrack(ctx).layers.get(year)?.JP["jp.unemployment_rate"]?.value ?? Number.NaN;

describe("街の失業率と産業（P21）", () => {
  it("舞台の62の市区町村すべてに、失業率と産業のデータがある", () => {
    expect(places).toHaveLength(62);
    const ctx = context();
    for (const place of places) {
      expect(townUnemploymentRatio(ctx, place, 2020), place).toBeGreaterThan(0.5);
      expect(exportFactor(ctx, place, 2020), place).toBeGreaterThan(0.7);
      expect(exportFactor(ctx, place, 2020), place).toBeLessThan(1.3);
    }
  });

  it("市区町村をまとめた表は、市区町村ごとの指標と同じ値", () => {
    for (const name of ["census_unemployment_rate", "secondary_industry_share"]) {
      for (const place of places) {
        const series = data.indicators?.find(({ id }) => id === `${place.toLowerCase()}.${name}`);
        expect(table(`jp.${name}_by_municipality`)?.places[place]?.points, place).toStrictEqual(
          series?.points,
        );
      }
    }
  });

  it("画面で読み込んである街の数が違っても、結果は同じ（ルール3）", () => {
    const base = context();
    const onlyHome: SimulationContext = {
      ...base,
      data: {
        ...data,
        indicators: (data.indicators ?? []).filter(
          ({ place }) => !/^JP-\d{5}$/.test(place) || place === "JP-28214",
        ),
      },
    };
    const moved = { home: { purchase: { place: "JP-27102" } } } as unknown as Parameters<
      typeof residenceOf
    >[1];
    expect(residenceOf(onlyHome, moved)).toBe("JP-27100");
    for (const industry of [undefined, "manufacturing"] as const) {
      expect(unemploymentIn(onlyHome, "JP-27100", 2009, industry)).toStrictEqual(
        unemploymentIn(base, "JP-27100", 2009, industry),
      );
    }
  });

  it("史実モードでは、街の失業率 ＝ 全国 × 街の倍率で、業種では変わらない", () => {
    const naha = context({ homePlace: "JP-47201" });
    expect(rate(naha, 2020)).toBeCloseTo(
      national(naha, 2020) * townUnemploymentRatio(naha, "JP-47201", 2020),
    );
    expect(rate(naha, 2020)).toBeGreaterThan(rate(context(), 2020) * 1.4);
    expect(rate(naha, 2020, "manufacturing")).toBe(rate(naha, 2020, "other"));
    expect(overseasImpactAt(naha, 2009)).toStrictEqual({ demand: 0, unemployment: 0 });
  });

  it("製造業は、輸出の増減が平均の2倍より強く、それ以外は平均より弱く届く", () => {
    expect(exportFactor(context(), "JP-28214", 2020, "manufacturing")).toBeCloseTo(2.69, 2);
    expect(exportFactor(context(), "JP-28214", 2020, "other")).toBeCloseTo(0.64, 2);
  });
});

describe("海外の「もしも」が街と仕事に届く（P21）", () => {
  it("中国の不況：製造業の失業率が、ほかの業種より大きく上がる", () => {
    const slump = whatIf("china-slump-2030");
    const base = context();
    const up = (industry?: "manufacturing" | "other") =>
      rate(slump, 2035, industry) - rate(base, 2035, industry);
    expect(up("manufacturing")).toBeGreaterThan(2 * up("other"));
    expect(up("other")).toBeGreaterThan(0);
    expect(rate(slump, 2029, "manufacturing")).toBeCloseTo(rate(base, 2029), 9);
  });

  it("海外から来た失業率の変化は、日本全体の変化とほぼ同じ（中国の不況は海外だけの出来事）", () => {
    const slump = whatIf("china-slump-2030");
    for (const year of [2030, 2035, 2045]) {
      const change = national(slump, year) - national(context(), year);
      expect(Math.abs(overseasImpactAt(slump, year).unemployment - change)).toBeLessThan(0.03);
    }
  });

  it("工場の多い街（大津町）は、少ない街（新宿区）より小売が大きく減る", () => {
    const retail = (place: string) =>
      townOverseasChange(whatIf("china-slump-2030", place), place, 2035).retail;
    expect(retail("JP-43403")).toBeLessThan(1.3 * retail("JP-13104"));
    expect(retail("JP-13104")).toBeLessThan(0);
  });

  it("街の指標：工場で働く人と小売が減り、改変の札が付く。人口と地価は動かない", () => {
    const region = (ctx: SimulationContext) =>
      runSimulation({ initial: ctx.initial, seed: 1, choices: [] }, data).find(
        ({ year }) => year === 2035,
      )?.state.region.indicators ?? {};
    const [before, after] = [region(context()), region(whatIf("china-slump-2030"))];
    for (const key of ["manufacturing_workers", "retail_sales_since_2012"]) {
      const id = `jp-28214.${key}`;
      expect(before[id]?.kind).toBe("scenario");
      expect(after[id]?.kind).toBe("counterfactual");
      expect(after[id]?.value).toBeLessThan(before[id]?.value ?? 0);
    }
    expect(after["jp-28214.population"]).toStrictEqual(before["jp-28214.population"]);
  });

  it("国内だけの「もしも」（バブル期の利上げ）は、街に届く海外の分を動かさない", () => {
    const ctx = whatIf("earlier-bubble-tightening");
    expect(buildWorldTrack(ctx).overseas.size).toBe(0);
    expect(rate(ctx, 1991, "manufacturing")).toBe(rate(ctx, 1991, "other"));
  });

  it("どの「もしも」でも、街の失業率は範囲の中で、1年の変化は上限（6ポイント）の中（ルール5）", () => {
    for (const { id } of data.branchPoints ?? []) {
      const ctx = whatIf(id, "JP-47201");
      for (const industry of [undefined, "manufacturing", "other"] as const) {
        let previous = Number.NaN;
        for (let year = 1973; year <= 2060; year += 1) {
          const now = rate(ctx, year, industry);
          expect(now).toBeGreaterThanOrEqual(0.5);
          expect(now).toBeLessThan(25);
          if (year > 1973)
            expect(Math.abs(now - previous), `${id} ${String(year)}`).toBeLessThan(6);
          previous = now;
        }
      }
    }
  });

  it("工場で働く人の1年の変化は、全国の実績でいちばん大きかった変化（2009年）を超えない（ルール5）", () => {
    const points =
      data.indicators?.find(({ id }) => id === "jp.manufacturing_workers")?.points ?? [];
    const largest = Math.max(
      ...points.flatMap(({ year, value }, i) => {
        const before = points[i - 1];
        return before?.year === year - 1 ? [Math.abs(100 * (value / before.value - 1))] : [];
      }),
    );
    expect(largest).toBeGreaterThan(5);
    for (const { id } of data.branchPoints ?? []) {
      const ctx = whatIf(id);
      for (let year = 1974; year <= 2060; year += 1) {
        const [now, before] = [year, year - 1].map(
          (y) => townOverseasChange(ctx, "JP-28214", y).workers,
        );
        expect(Math.abs((now ?? 0) - (before ?? 0))).toBeLessThan(largest);
      }
    }
  });
});

describe("仕事の業種（P21）", () => {
  const job = { firmSize: "medium", employment: "regular" } as const;

  it("年収は業種で変わり、業種を決めなければ今までと同じ", () => {
    const ctx = context();
    const plain = jobPayFactor(ctx, job, 45);
    const factory = jobPayFactor(ctx, { ...job, industry: "manufacturing" }, 45);
    const other = jobPayFactor(ctx, { ...job, industry: "other" }, 45);
    expect(factory?.bonus).toBeGreaterThan(plain?.bonus ?? 0);
    expect(other?.bonus).toBeLessThan(plain?.bonus ?? 0);
    expect(jobPayFactor(ctx, { ...job, industry: undefined }, 45)).toStrictEqual(plain);
  });

  it("失業の確率は、住む街と業種で変わる", () => {
    const rule = LIFE_EVENT_RULES.find(({ id }) => id === LIFE_EVENT_IDS.jobLoss);
    const chance = (ctx: SimulationContext, industry?: "manufacturing" | "other") => {
      const records = runSimulation({ initial: ctx.initial, seed: 3, choices: [] }, data);
      const state = records.find(({ year }) => year === 2034)?.state;
      if (state === undefined || rule === undefined) throw new Error("記録がありません");
      const protagonist = {
        ...state.protagonist,
        stage: "working" as const,
        home: null,
        job: { ...job, industry, since: 2030 },
      };
      return rule.probability({ ...state, protagonist }, 2035, ctx);
    };
    const slump = whatIf("china-slump-2030");
    expect(chance(slump, "manufacturing")).toBeGreaterThan(chance(slump, "other"));
    expect(chance(context({ homePlace: "JP-47201" }))).toBeGreaterThan(1.3 * chance(context()));
  });

  it("別の市に家を買った人は、その市の失業率で計算する（政令指定都市の区は市のデータ）", () => {
    const home = (place: string) =>
      ({ home: { purchase: { place } } }) as unknown as Parameters<typeof residenceOf>[1];
    expect(residenceOf(context(), { home: null })).toBe("JP-28214");
    expect(residenceOf(context(), home("JP-27102"))).toBe("JP-27100");
    expect(residenceOf(context(), home("JP-28202"))).toBe("JP-28202");
  });
});
