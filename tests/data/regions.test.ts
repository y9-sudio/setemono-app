/**
 * 舞台の追加（P12）：阪神間の6市のどれを選んでも、その市のデータで最後まで計算でき、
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
import { loadAllWorldData, loadRegionIndicators, REGION_DIRS } from "../support/load-data";

const data = loadAllWorldData();
const CITIES = Object.keys(REGION_DIRS)
  .map((place) => place.toUpperCase())
  .filter((place) => place !== "JP-28");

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

describe("阪神間の6市（P12）", () => {
  it("6市がそろっている", () => {
    expect(CITIES.toSorted()).toStrictEqual([
      "JP-28202",
      "JP-28204",
      "JP-28206",
      "JP-28207",
      "JP-28214",
      "JP-28217",
    ]);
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
        // 確定値がまだない2025年の年齢の割合だけ、公式推計が入る
        const others = Object.entries(state.region.indicators).filter(
          ([, value]) => value.kind !== "fact",
        );
        expect(others.every(([, value]) => value.kind === "projection" && year === 2025)).toBe(
          true,
        );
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

    it("出来事は、世界・国・兵庫県とその市のものだけで、市が生まれたカードと震災のカードがある", () => {
      const cards = new Map(data.eventCards.map((card) => [card.id, card]));
      const shown = play(place, 1920)
        .flatMap(({ log }) => log.events)
        .flatMap(({ id }) => cards.get(id) ?? []);
      for (const card of shown.filter(({ place: where }) => where.includes("-"))) {
        expect(appliesToRegion(card.place, place), card.id).toBe(true);
      }
      expect(shown.some(({ id }) => id === `${place.toLowerCase()}-1995-earthquake-damage`)).toBe(
        true,
      );
      // 市が生まれた年は、エンジンの設定と事実カードで同じ（尼崎市の1916年は計算の始まりより前なので、カードで見る）
      const founded = data.eventCards.find(
        (card) => card.place === place && card.id.endsWith("-city-founded"),
      );
      expect(Number(founded?.date.slice(0, 4))).toBe(LIFE_PARAMS.events.cityFoundedIn[place]);
    });

    it("主人公の影響の上限がある", () => {
      expect(data.influenceLimits?.some((limits) => limits.place === place)).toBe(true);
    });
  });

  it("市議会議員・市長の選挙は、市が生まれた年と1947年の遅いほうから", () => {
    expect(CITIES.map((place) => [place, cityElectionsFrom(place)])).toStrictEqual(
      CITIES.map((place) => [place, ["JP-28214", "JP-28217"].includes(place) ? 1954 : 1947]),
    );
    expect(cityElectionsFrom("JP-13101")).toBe(Number.POSITIVE_INFINITY);
    const law = data.eventCards.find(({ id }) => id === "jp-1947-local-autonomy-law");
    expect(Number(law?.date.slice(0, 4))).toBe(LIFE_PARAMS.events.localAutonomyFrom);
    for (const place of ["JP-28202", "JP-28217"]) {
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
