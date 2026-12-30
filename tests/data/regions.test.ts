/**
 * 舞台の追加（P12・P13・P15・P16）：62の市区町のどれを選んでも、その市区町のデータで最後まで計算でき、
 * ほかの市の値・出来事が混ざらないことを、実データで確かめる。
 */
import {
  appliesToRegion,
  cityElectionsFrom,
  electsMayor,
  LIFE_EVENT_IDS,
  LIFE_PARAMS,
  runSimulation,
  type YearRecord,
} from "@toki/engine";
import { describe, expect, it } from "vitest";
import { HOME_PLACES } from "../../apps/web/src/game/homePlaces";
import { loadAllWorldData, loadRegionIndicators, REGION_DIRS } from "../support/load-data";

const data = loadAllWorldData();
const CITIES = Object.keys(REGION_DIRS)
  .map((place) => place.toUpperCase())
  .filter((place) => /^JP-\d{5}$/.test(place));

/** 選挙の始まる年が1947年ではない（そのあとで生まれた）市町。 */
const ELECTIONS_FROM: Readonly<Record<string, number>> = {
  "JP-28214": 1954,
  "JP-28217": 1954,
  "JP-28219": 1958,
  "JP-28301": 1955,
  "JP-27211": 1948,
  "JP-27220": 1956,
  "JP-27224": 1966,
  "JP-27321": 1977,
  "JP-27322": 1956,
  "JP-26204": 1951,
  "JP-26206": 1955,
  "JP-26207": 1972,
  "JP-26208": 1972,
  "JP-26209": 1972,
  "JP-26210": 1977,
  "JP-26211": 1997,
  "JP-43216": 2006,
  "JP-43403": 1956,
  "JP-43404": 1955,
  "JP-11100": 2001,
  "JP-14150": 1954,
  "JP-40100": 1963,
  "JP-47211": 1974,
};

/** 国勢調査の人口が1960年からではない市。沖縄県の市は、この資料に1965年までの値がない（data/TODO.md、P16）。 */
/** 国勢調査の年なのに、人口の値がない市と年（data/TODO.md）。 */
const NO_POPULATION: Readonly<Record<string, readonly number[]>> = { "JP-47201": [1965] };

/** 府県の出来事カード（P16 までにあるもの）。ここにない府県には、まだない。 */
const REGIONAL_CARDS: Readonly<Record<string, readonly string[]>> = {
  "13": ["jp-13-1952-ward-mayor-appointed", "jp-13-1975-ward-mayor-elected"],
  "25": ["jp-25-1980-lake-biwa-ordinance"],
  "26": [
    "jp-26-1953-minami-yamashiro-flood",
    "jp-26-1987-gakken-city-law",
    "jp-26-2015-kyoto-jukan-expressway",
  ],
  "27": ["jp-27-1970-osaka-expo"],
  "28": ["jp-28-1995-hanshin-awaji-earthquake"],
  "43": ["jp-43-2016-kumamoto-earthquake"],
  "47": ["jp-47-1972-okinawa-reversion"],
};

function play(homePlace: string, birthYear = 1980, seed = 1): YearRecord[] {
  return runSimulation(
    {
      initial: {
        mode: "historical",
        futureScenario: "standard",
        birthYear,
        homePlace,
        startYear: Math.min(birthYear, 1960),
        endYear: 2100,
      },
      seed,
      choices: [],
    },
    data,
  );
}

describe("舞台に選べる62の市区町（P12・P13・P15・P16）", () => {
  it("画面の一覧と同じ市町がそろっている", () => {
    expect(CITIES).toHaveLength(62);
    expect(CITIES.toSorted()).toStrictEqual(HOME_PLACES.map(({ id }) => id).toSorted());
  });

  describe.each(CITIES)("%s", (place) => {
    const records = play(place);
    const own = loadRegionIndicators().filter((series) => series.place === place);
    const prefix = `${place.toLowerCase()}.`;

    it("1960〜2025年の史実の値は、その市のデータの値だけ（ない年は埋めない）", () => {
      for (const { year, state } of records.filter((record) => record.year <= 2025)) {
        const expected = own.flatMap((series) => {
          const point = series.points.find((candidate) => candidate.year === year);
          return point === undefined ? [] : [[series.id, { value: point.value, kind: "fact" }]];
        });
        const actual = Object.fromEntries(
          Object.entries(state.region.indicators).filter(([, value]) => value.kind === "fact"),
        );
        expect(actual, String(year)).toStrictEqual(Object.fromEntries(expected));
        // 2025年までは国勢調査などの値だけで、公式推計は入らない（2025年の年齢の割合も P14 で史実になった）
        const others = Object.entries(state.region.indicators).filter(
          ([, value]) => value.kind !== "fact",
        );
        expect(others, String(year)).toStrictEqual([]);
        expect(state.region.deviation).toBe(0);
      }
    });

    it("国勢調査の年の人口と、2050年の公式推計・2060年の延長がある", () => {
      const at = (year: number) =>
        records.find((record) => record.year === year)?.state.region.indicators[
          `${prefix}population`
        ];
      const none = NO_POPULATION[place] ?? [];
      for (let year = 1960; year <= 2025; year += 5) {
        expect(at(year)?.kind, String(year)).toBe(none.includes(year) ? undefined : "fact");
      }
      expect(at(2050)?.kind).toBe("projection");
      expect(at(2060)?.kind).toBe("extrapolation");
    });

    it("出来事は、世界・国・その府県と市町のものだけで、市町が生まれたカード（P12の市は震災のカードも）がある", () => {
      const cards = new Map(data.eventCards.map((card) => [card.id, card]));
      const turns = play(place, 1920);
      const shown = turns.flatMap(({ log }) => log.events).flatMap(({ id }) => cards.get(id) ?? []);
      for (const card of shown.filter(({ place: where }) => where.includes("-"))) {
        expect(appliesToRegion(card.place, place), card.id).toBe(true);
      }
      const damage = `${place.toLowerCase()}.earthquake_houses_destroyed`;
      expect(shown.some(({ id }) => id === `${place.toLowerCase()}-1995-earthquake-damage`)).toBe(
        own.some(({ id }) => id === damage),
      );
      // 都道府県の出来事：遊んだ年の間にあるカードが、すべて1回ずつ出る（P17）
      const regional = shown.map(({ id }) => id).filter((id) => /^jp-\d{2}-/.test(id));
      const [first, last] = [turns[0]?.year ?? 0, turns.at(-1)?.year ?? 0];
      const inPlay = data.eventCards.filter(({ place: where, date }) => {
        const year = Number(date.slice(0, 4));
        return where === place.slice(0, 5) && year >= first && year <= last;
      });
      expect(regional.toSorted()).toStrictEqual(inPlay.map(({ id }) => id).toSorted());
      expect(regional).toEqual(
        expect.arrayContaining([...(REGIONAL_CARDS[place.slice(3, 5)] ?? [])]),
      );
      // 市が生まれた年は、エンジンの設定と事実カードで同じ（尼崎市の1916年は計算の始まりより前なので、カードで見る）
      const founded = data.eventCards.find(
        (card) => card.place === place && /-(city|town|village|ward)-founded$/.test(card.id),
      );
      expect(Number(founded?.date.slice(0, 4))).toBe(LIFE_PARAMS.events.cityFoundedIn[place]);
    });

    it("主人公の影響の上限がある", () => {
      expect(data.influenceLimits?.some((limits) => limits.place === place)).toBe(true);
    });
  });

  it("市議会議員・市長の選挙は、市が生まれた年と1947年の遅いほうから", () => {
    expect(CITIES.map((place) => [place, cityElectionsFrom(place)])).toStrictEqual(
      CITIES.map((place) => [place, ELECTIONS_FROM[place] ?? 1947]),
    );
    expect(cityElectionsFrom("JP-13101")).toBe(Number.POSITIVE_INFINITY);
    const law = data.eventCards.find(({ id }) => id === "jp-1947-local-autonomy-law");
    expect(Number(law?.date.slice(0, 4))).toBe(LIFE_PARAMS.events.localAutonomyFrom);
    for (const place of ["JP-28202", "JP-28217", "JP-27321", "JP-43216"]) {
      for (let seed = 1; seed <= 20; seed += 1) {
        for (const { year, log } of play(place, 1920, seed)) {
          if (log.events.some(({ id }) => id === LIFE_EVENT_IDS.councilElection)) {
            expect(year).toBeGreaterThanOrEqual(cityElectionsFrom(place));
          }
        }
      }
    }
  });

  it("東京の特別区の区長選挙は、1952〜1974年には起きない（P16）", () => {
    const { from, to } = LIFE_PARAMS.events.wardMayorNotElected;
    const year = (id: string) =>
      Number(data.eventCards.find((card) => card.id === id)?.date.slice(0, 4));
    expect(year("jp-13-1952-ward-mayor-appointed")).toBe(from);
    expect(year("jp-13-1975-ward-mayor-elected")).toBe(to + 1);
    expect([1946, 1947, 1951, 1952, 1974, 1975].map((y) => electsMayor("JP-13112", y))).toEqual([
      false,
      true,
      true,
      false,
      false,
      true,
    ]);
    // 政令指定都市は、そのまま続く
    expect(electsMayor("JP-14100", 1960)).toBe(true);
  });
});
