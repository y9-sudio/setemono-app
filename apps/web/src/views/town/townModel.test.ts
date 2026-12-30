import {
  municipalityKind,
  LAND_PRICE_TABLE_ID,
  placeSeriesAt,
  runSimulation,
  type YearRecord,
} from "@toki/engine";
import type { InitialConditions } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { loadWorldData } from "../../data/worldData";
import { HOME_PLACES } from "../../game/homePlaces";
import { townItems } from "./townItems";
import { TOWN_LAYOUT } from "./townLayout";
import {
  apportion,
  buildTown,
  HOME_TYPES,
  householdsAt,
  TOWN_SCALE,
  townScale,
  type TownModel,
} from "./townModel";

const WORLD = await loadWorldData(HOME_PLACES.map(({ id }) => id));
const initial: InitialConditions = {
  mode: "historical",
  futureScenario: "standard",
  birthYear: 1980,
  homePlace: "JP-28214",
  startYear: 1960,
  endYear: 2100,
};
const records = runSimulation({ initial, seed: 1, choices: [] }, WORLD);
const cpi = WORLD.indicators?.find((series) => series.id === "jp.cpi");

function recordOf(year: number): YearRecord {
  const record = records.find((r) => r.year === year);
  if (record === undefined) throw new Error(`${String(year)}年の記録がありません`);
  return record;
}

function town(year: number): TownModel {
  const record = recordOf(year);
  return buildTown({
    records,
    year,
    homePlace: initial.homePlace,
    cpi,
    landPrice:
      placeSeriesAt(
        { initial, seed: 1, data: WORLD, lifeEventRules: [] },
        LAND_PRICE_TABLE_ID,
        initial.homePlace,
        year,
      ) ?? null,
    protagonist: record.state.protagonist,
  });
}
const row = (model: TownModel, id: string) => model.rows.find((r) => r.id === id);
const countType = (model: TownModel, type: string) =>
  model.homes.filter((home) => home.type === type).length;

describe("apportion（整数に分ける）", () => {
  it("合計を保ち、割合に比例させる", () => {
    expect(apportion(10, [1, 1, 1])).toEqual([4, 3, 3]);
    expect(apportion(7, [50, 30, 20])).toEqual([4, 2, 1]);
    expect(apportion(5, [0, 0])).toEqual([0, 0]);
  });
});

describe("模型の街（第2段階）", () => {
  it("住まいの数は宝塚市の世帯数の史実の値から決まる", () => {
    expect(town(1960).homes).toHaveLength(Math.round(18_348 / TOWN_SCALE.householdsPerHome));
    expect(town(2025).homes).toHaveLength(Math.round(94_579 / TOWN_SCALE.householdsPerHome));
    expect(row(town(1975), "homes")?.basis).toMatchObject({ year: 1975, kind: "fact" });
  });

  it("2000年より前は住まいの種類がわからないと示し、推測で種類を決めない（ルール1）", () => {
    const before = town(1999);
    expect(before.homes.every((home) => home.type === "unknown")).toBe(true);
    expect(row(before, "home-types")?.value).toBeNull();
  });

  it("2000年からは、国勢調査の建て方の割合どおりに種類を分ける", () => {
    const model = town(2020);
    // 2020年：主世帯 一戸建 45,191 ／ 6区分の合計 93,544
    expect(countType(model, "detached") / model.homes.length).toBeCloseTo(45_191 / 93_544, 2);
    expect(HOME_TYPES.reduce((sum, type) => sum + countType(model, type.id), 0)).toBe(
      model.homes.length,
    );
    expect(row(town(2023), "home-types")?.basis?.year).toBe(2020);
  });

  it("データが始まる前・途切れた後を区別する（店：1974〜2007年と2012〜2021年）", () => {
    expect(town(1973).shops).toBe(0);
    expect(row(town(1973), "shops")?.value).toBeNull();
    expect(town(2007).shopsLook).toBe("fact");
    expect(row(town(2007), "shops")?.note).toBeNull();
    // 2008〜2011年は2007年の値のまま。2012年からは別の調査の値に切り替わり、比べられないことを書く
    expect(row(town(2011), "shops")?.basis?.year).toBe(2007);
    expect(row(town(2012), "shops")?.basis?.year).toBe(2012);
    expect(town(2012).shopsLook).toBe("fact");
    expect(row(town(2012), "shops")?.note).toContain("調査の方法が違う");
    expect(town(2029).shops).toBe(town(2021).shops);
    expect(town(2029).shopsLook).toBe("stale");
    expect(row(town(2029), "shops")?.basis?.year).toBe(2021);
    // 人口の推計のある年からは、住民1人あたりの販売額が変わらないとした仮定（P21）
    expect(town(2030).shopsLook).toBe("future");
    expect(row(town(2030), "shops")?.basis).toMatchObject({ year: 2030, kind: "scenario" });
    expect(town(2030).shops).toBeGreaterThan(0);
    expect(row(town(2030), "shops")?.note).toContain("仮定");
    expect(town(2060).shops).toBeLessThan(town(2021).shops);
  });

  it("金額は2020年の物価に直して比べる（1974年の名目367億円をそのまま使わない）", () => {
    const value = row(town(1974), "shops")?.basis?.value ?? 0;
    expect(value).toBeGreaterThan(70_000_000_000);
    expect(value).toBeLessThan(85_000_000_000);
  });

  it("震災の印は1995年だけに出し、世帯数の模型は減らさない", () => {
    const model = town(1995);
    expect(model.destroyedLots).toHaveLength(Math.round(3_559 / 200));
    expect(model.homes.filter((home) => home.damage !== null)).toHaveLength(
      Math.round(9_313 / 200),
    );
    const households = householdsAt(records, "jp-28214", 1995)?.value ?? 0;
    expect(model.homes).toHaveLength(Math.round(households / TOWN_SCALE.householdsPerHome));
    for (const year of [1994, 1996]) {
      expect(town(year).destroyedLots).toHaveLength(0);
      expect(row(town(year), "damage")).toBeUndefined();
    }
  });

  it("未来の世帯数は人口の推計から出した仮定（scenario）で、減った分は空き区画になる", () => {
    expect(row(town(2026), "homes")?.basis).toMatchObject({ year: 2025, kind: "fact" });
    const future = town(2050);
    expect(row(future, "homes")?.basis?.kind).toBe("scenario");
    expect(row(future, "people")?.basis?.kind).toBe("projection");
    expect(future.homesLook).toBe("future");
    expect(future.homes.length).toBeLessThan(town(2025).homes.length);
    expect(future.vacantLots.length).toBeGreaterThan(0);
    expect(row(town(2060), "people")?.basis?.kind).toBe("extrapolation");
  });

  it("人は年齢の割合で分け、1980年より前は年齢を決めない", () => {
    expect(new Set(town(1970).figures)).toEqual(new Set(["unknown"]));
    const model = town(2020);
    const elderly = model.figures.filter((age) => age === "elderly").length;
    expect(elderly / model.figures.length).toBeCloseTo(0.286, 2);
  });

  it("どの年も区画が足り、2つの模型が同じ区画に重ならない", () => {
    for (const { year } of records) {
      const model = town(year);
      const households = householdsAt(records, "jp-28214", year)?.value ?? 0;
      expect(model.homes, String(year)).toHaveLength(
        Math.round(households / TOWN_SCALE.householdsPerHome),
      );
      const slots = [
        ...model.homes.map((home) => home.slot),
        ...model.vacantLots,
        ...model.destroyedLots,
      ];
      expect(new Set(slots).size, String(year)).toBe(slots.length);
      expect(model.shops).toBeLessThan(TOWN_LAYOUT.shops.length);
      expect(model.figures.length).toBeLessThan(TOWN_LAYOUT.people.length);
    }
  });

  it("同じ記録・同じ年なら同じ街になる（ルール3）", () => {
    expect(town(2005)).toEqual(town(2005));
    expect(townItems(town(2005), "#fff")).toEqual(townItems(town(2005), "#fff"));
  });

  it("主人公の家は、生まれる前は置かない", () => {
    expect(town(1970).protagonistHome).toBe("none");
    expect(town(1990).protagonistHome).toBe("here");
  });
});

describe("主人公の影響（D8）", () => {
  /** 記録に、ずれだけを書き足したもの（模型の数え方を確かめるための架空のずれ） */
  const shifted = (population: number, retail_sales: number): YearRecord[] =>
    records.map((record) => ({
      ...record,
      state: {
        ...record.state,
        region: {
          ...record.state.region,
          offsets: { ...record.state.region.offsets, population, retail_sales },
        },
      },
    }));
  const build = (source: readonly YearRecord[], year: number): TownModel =>
    buildTown({
      records: source,
      year,
      homePlace: initial.homePlace,
      cpi,
      landPrice: null,
      protagonist: recordOf(year).state.protagonist,
    });

  it("増えた分の住まいと店だけに印を付け、街全体の見た目は変えない", () => {
    const base = build(records, 2020);
    const model = build(shifted(10, 60), 2020);
    expect(model.homes.length).toBeCloseTo(base.homes.length * 1.1, -1);
    expect(model.homes.filter((home) => home.added)).toHaveLength(
      model.homes.length - base.homes.length,
    );
    expect(model.homesLook).toBe(base.homesLook);
    // 小売の値は2016年の調査のものだが、主人公の影響は表示している年のものをかける
    expect(model.shops).toBeGreaterThan(base.shops);
    expect(model.addedShops).toBe(model.shops - base.shops);
    expect(row(model, "homes")?.influence).toContain("+10.0%");
    expect(row(model, "homes")?.basis?.kind).toBe("counterfactual");
    expect(row(base, "homes")?.influence).toBeNull();
  });

  it("未来の世帯数にも、影響を1回だけかける", () => {
    const base = householdsAt(records, "jp-28214", 2050)?.value ?? 0;
    const value = householdsAt(shifted(10, 0), "jp-28214", 2050)?.value ?? 0;
    expect(value / base).toBeCloseTo(1.1, 4);
  });

  it("減ったときは、増えた印を付けない", () => {
    const model = build(shifted(-5, -20), 2020);
    expect(model.addedShops).toBe(0);
    expect(model.homes.some((home) => home.added)).toBe(false);
    expect(row(model, "homes")?.influence).toContain("−5.0%");
  });
});

/** 財政のデータが1988年度から始まらない市（宝塚市は市の統計書、さいたま市・合志市は合併のあとだけ、
 * 名古屋市は市の長い表がある）。 */
const FINANCE_FROM: Readonly<Record<string, number>> = {
  "JP-28214": 1979,
  "JP-11100": 2001,
  "JP-43216": 2005,
  "JP-23100": 1965,
};

describe("舞台の市ごとの模型の街（P12）", () => {
  it.each(HOME_PLACES.map(({ id, name }) => [name, id]))(
    "%s：模型が区画に入りきり、値のない年は始まりの年を書く",
    (_name, homePlace) => {
      const cityRecords = runSimulation(
        { initial: { ...initial, homePlace }, seed: 1, choices: [] },
        WORLD,
      );
      const build = (year: number) => {
        const record = cityRecords.find((r) => r.year === year);
        if (record === undefined) throw new Error(`${String(year)}年の記録がありません`);
        return buildTown({
          records: cityRecords,
          year,
          homePlace,
          cpi,
          landPrice: null,
          protagonist: record.state.protagonist,
        });
      };
      const scale = townScale(homePlace);
      const prefix = homePlace.toLowerCase();
      for (let year = 1960; year <= 2100; year += 1) {
        const households = householdsAt(cityRecords, prefix, year)?.value ?? 0;
        expect(build(year).homes, String(year)).toHaveLength(
          Math.round(households / scale.householdsPerHome),
        );
      }
      for (const year of [1991, 2007]) {
        const sales = row(build(year), "shops")?.basis?.value ?? 0;
        expect(build(year).shops).toBe(Math.round(sales / scale.salesPerShop));
      }
      expect(build(1970).figures.length).toBeGreaterThan(0);
      expect(build(2025).hallFloors).toBeGreaterThan(0);
      const account = homePlace === "JP-28214" ? "一般会計の歳出" : "普通会計の歳出";
      expect(row(build(2025), "hall")?.value).toContain(account);
      expect(row(build(1960), "hall")?.note).toBe(
        `${municipalityKind(homePlace)}の財政のデータは${String(FINANCE_FROM[homePlace] ?? 1988)}年度から`,
      );
    },
  );

  it("世帯数のデータがない年は家を置かず、推測で埋めない（尼崎市は1970年から）", () => {
    const amagasaki = { ...initial, homePlace: "JP-28202" };
    const cityRecords = runSimulation({ initial: amagasaki, seed: 1, choices: [] }, WORLD);
    const record = cityRecords.find((r) => r.year === 1965);
    if (record === undefined) throw new Error("1965年の記録がありません");
    const model = buildTown({
      records: cityRecords,
      year: 1965,
      homePlace: "JP-28202",
      cpi,
      landPrice: null,
      protagonist: record.state.protagonist,
    });
    expect(model.homes).toHaveLength(0);
    expect(row(model, "homes")?.value).toBeNull();
    expect(row(model, "homes")?.note).toContain("1970年から");
  });
});
