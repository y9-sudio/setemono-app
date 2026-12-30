/**
 * 中国・韓国・ドイツ（P19）のテスト：未来の計算、先行・遅れのデータ、出来事カードと、
 * 輸出を通した日本への届き方（P20）。
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  buildWorldTrack,
  OTHER_COUNTRIES,
  otherCountryIds,
  overseasDemandId,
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

  it("海外の「もしも」を選ばなければ、日本・アメリカ・世界・街の計算は、3か国のデータがなくても同じ", () => {
    const without: WorldData = {
      ...data,
      indicators: (data.indicators ?? []).filter((s) => !isOther(s.place)),
      projections: (data.projections ?? []).filter((p) => !isOther(p.series.place)),
    };
    for (const overrides of [
      {},
      { futureScenario: "optimistic" },
      { futureScenario: "pessimistic" },
    ] satisfies Partial<InitialConditions>[]) {
      const a = track(overrides);
      const b = track(overrides, without);
      expect(a.spillover).toStrictEqual(b.spillover);
      expect(a.region).toStrictEqual(b.region);
      for (const [year, layers] of a.layers) {
        const other = b.layers.get(year);
        // 未来の輸出の割合と、日本に届く幅（ここではいつも 0）は、3か国の計算があるときだけ入る
        const japan = Object.fromEntries(
          Object.entries(layers.JP).filter(
            ([id]) =>
              other?.JP[id] !== undefined || !/^jp\.(export_share|overseas_demand)_/.test(id),
          ),
        );
        for (const country of OTHER_COUNTRIES) {
          expect(layers.JP[overseasDemandId(country)]?.value ?? 0).toBe(0);
        }
        expect([japan, layers.US, layers.world]).toStrictEqual([
          other?.JP,
          other?.US,
          other?.world,
        ]);
        if (year > 2025) expect(other?.CN).toStrictEqual({});
      }
    }
  });

  it("3か国に関わらない分岐点なら、改変世界モードでも3か国の値はそのまま", () => {
    const plaza = track(PLAZA);
    for (const [year, layers] of plaza.layers) {
      for (const country of OTHER_COUNTRIES) {
        expect(layers[country]).toStrictEqual(standard.layers.get(year)?.[country]);
      }
    }
  });
});

describe("海外の出来事が日本に届く（P20）", () => {
  it("3か国に関わらない分岐点では、日本の値は3か国の強さを変えても（計算の誤差のほかは）同じ", () => {
    const [a, b] = [1, 0].map((s) =>
      track({
        ...PLAZA,
        world: { ...PLAZA.world, overseasStrength: { CN: s, KR: s, DE: s } },
      }),
    );
    for (const id of ["jp.real_gdp", "jp.cpi"]) {
      for (const year of [1990, 2020, 2060]) {
        const ratio =
          (a?.layers.get(year)?.JP[id]?.value ?? Number.NaN) /
          (b?.layers.get(year)?.JP[id]?.value ?? Number.NaN);
        expect(ratio, `${id}@${String(year)}`).toBeCloseTo(1, 9);
      }
    }
  });

  const standard = track();
  const branch = (id: string, overseasStrength?: Partial<Record<OtherCountry, number>>) =>
    track({
      mode: "counterfactual",
      world: {
        branchPoints: [{ id, strength: 1 }],
        ...(overseasStrength === undefined ? {} : { overseasStrength }),
      },
    });
  const value = (t: typeof standard, year: number, id: string) => {
    const layer = id.slice(0, 2).toUpperCase() as "JP" | OtherCountry;
    return t.layers.get(year)?.[layer][id];
  };
  /** 標準の計算からの、実質GDPの違い（%） */
  const gdpGap = (t: typeof standard, year: number, country: "jp" | "cn" | "kr" | "de") =>
    100 *
    ((value(t, year, `${country}.real_gdp`)?.value ?? Number.NaN) /
      (value(standard, year, `${country}.real_gdp`)?.value ?? Number.NaN) -
      1);

  it.each([
    ["china-slump-2030", "cn", "CN"],
    ["korea-slump-2030", "kr", "KR"],
    ["germany-slump-2030", "de", "DE"],
  ] as const)("%s：その国が落ち込み、日本には輸出の割合の分だけ届く", (id, prefix, country) => {
    const slump = branch(id);
    expect(gdpGap(slump, 2029, "jp")).toBe(0);
    expect(gdpGap(slump, 2030, prefix)).toBeLessThan(-3);
    const share = value(slump, 2030, `jp.export_share_${prefix}`);
    expect(share?.kind).toBe("scenario");
    expect(share?.value).toBe(value(standard, 2025, `jp.export_share_${prefix}`)?.value);
    const effect = value(slump, 2030, overseasDemandId(country));
    expect(effect?.kind).toBe("counterfactual");
    // 最初の年の日本のGDPの違いは、届いた幅と同じ
    expect(effect?.value).toBeLessThan(0);
    expect(gdpGap(slump, 2030, "jp")).toBeCloseTo(effect?.value ?? Number.NaN, 2);
    expect(Math.abs(gdpGap(slump, 2030, "jp"))).toBeLessThan(0.3);
    // ほかの2か国とアメリカは動かない
    for (const other of OTHER_COUNTRIES.filter((c) => c !== country)) {
      expect(slump.layers.get(2035)?.[other]).toStrictEqual(standard.layers.get(2035)?.[other]);
    }
    expect(slump.layers.get(2035)?.US["us.real_gdp"]?.value).toBeCloseTo(
      standard.layers.get(2035)?.US["us.real_gdp"]?.value ?? Number.NaN,
    );
  });

  it("強さを変えると、日本に届く幅がその倍率になる。0倍なら日本は変わらない", () => {
    const at = (strength: number) =>
      gdpGap(branch("china-slump-2030", { CN: strength }), 2030, "jp");
    expect(at(3) / at(1)).toBeCloseTo(3, 1);
    expect(at(0)).toBeCloseTo(0, 9);
  });

  it("過去の「もしも」：分岐の前は史実のまま、その年から先の3か国が改変になる（ルール2）", () => {
    const korea = branch("no-korean-currency-crisis");
    expect(korea.layers.get(1997)?.KR).toStrictEqual(standard.layers.get(1997)?.KR);
    expect(value(korea, 1998, "kr.real_gdp")?.kind).toBe("counterfactual");
    expect(value(korea, 1998, "kr.population")?.kind).toBe("fact");
    expect(gdpGap(korea, 1998, "kr")).toBeGreaterThan(5);
    expect(gdpGap(korea, 1998, "jp")).toBeGreaterThan(0);
    const wto = branch("no-china-wto-accession");
    expect(gdpGap(wto, 2011, "cn")).toBeLessThan(-15);
    expect(gdpGap(wto, 2011, "jp")).toBeLessThan(0);
    expect(gdpGap(wto, 2011, "jp")).toBeGreaterThan(-1);
  });

  it("世界金融危機を外すと、ドイツの落ち込みもなくなる", () => {
    expect(gdpGap(branch("no-global-financial-crisis"), 2009, "de")).toBeGreaterThan(3);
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
