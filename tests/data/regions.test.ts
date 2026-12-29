/**
 * 舞台の追加（P12・P13・P15）：阪神間・北摂・大阪市・神戸市・京都市の21市町のどれを選んでも、その市町のデータで最後まで計算でき、
 * ほかの市の値・出来事が混ざらないことを、実データで確かめる。
 */
import {
  appliesToRegion,
  cityElectionsFrom,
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

describe("舞台に選べる21市町（P12・P13・P15）", () => {
  it("画面の一覧と同じ市町がそろっている", () => {
    expect(CITIES).toHaveLength(21);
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
      for (let year = 1960; year <= 2025; year += 5) expect(at(year)?.kind, `${year}`).toBe("fact");
      expect(at(2050)?.kind).toBe("projection");
      expect(at(2060)?.kind).toBe("extrapolation");
    });

    it("出来事は、世界・国・その府県と市町のものだけで、市町が生まれたカード（P12の市は震災のカードも）がある", () => {
      const cards = new Map(data.eventCards.map((card) => [card.id, card]));
      const shown = play(place, 1920)
        .flatMap(({ log }) => log.events)
        .flatMap(({ id }) => cards.get(id) ?? []);
      for (const card of shown.filter(({ place: where }) => where.includes("-"))) {
        expect(appliesToRegion(card.place, place), card.id).toBe(true);
      }
      const damage = `${place.toLowerCase()}.earthquake_houses_destroyed`;
      expect(shown.some(({ id }) => id === `${place.toLowerCase()}-1995-earthquake-damage`)).toBe(
        own.some(({ id }) => id === damage),
      );
      // 府県の出来事：京都府のカードはまだない（P15）
      const regional = shown.map(({ id }) => id).filter((id) => /^jp-\d{2}-/.test(id));
      if (place.startsWith("JP-28")) {
        expect(regional).toContain("jp-28-1995-hanshin-awaji-earthquake");
      } else if (place.startsWith("JP-27")) {
        expect(regional).toContain("jp-27-1970-osaka-expo");
      } else {
        expect(regional).toStrictEqual([]);
      }
      // 市が生まれた年は、エンジンの設定と事実カードで同じ（尼崎市の1916年は計算の始まりより前なので、カードで見る）
      const founded = data.eventCards.find(
        (card) => card.place === place && /-(city|town)-founded$/.test(card.id),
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
    for (const place of ["JP-28202", "JP-28217", "JP-27321"]) {
      for (let seed = 1; seed <= 20; seed += 1) {
        for (const { year, log } of play(place, 1920, seed)) {
          if (log.events.some(({ id }) => id === LIFE_EVENT_IDS.councilElection)) {
            expect(year).toBeGreaterThanOrEqual(cityElectionsFrom(place));
          }
        }
      }
    }
  });
});
