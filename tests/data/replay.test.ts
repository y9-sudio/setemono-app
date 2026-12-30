/**
 * 実データでエンジンを回し、史実モードの手順1が世界・国レベルの指標を、手順3が舞台（宝塚市）の指標を
 * データどおりに読むことを確かめる。（マクロモデルの史実再現テスト（ルール4）は tests/calibration/）
 */
import { runSimulation } from "@toki/engine";
import { describe, expect, it } from "vitest";
import { loadCountryIndicators, loadRegionIndicators } from "../support/load-data";

const countryIndicators = loadCountryIndicators();
/** 舞台の宝塚市（と兵庫県）の指標。ほかの市は tests/data/regions.test.ts で確かめる */
const regionIndicators = loadRegionIndicators().filter(({ place }) =>
  ["JP-28", "JP-28214"].includes(place),
);
const indicators = [...countryIndicators, ...regionIndicators];
const records = runSimulation(
  {
    initial: {
      mode: "historical",
      futureScenario: "standard",
      birthYear: 1980,
      homePlace: "JP-28214",
      startYear: 1960,
      endYear: 2025,
    },
    seed: 1,
    choices: [],
  },
  { version: "replay-test", eventCards: [], indicators },
);

describe("史実モードで実データを読む（手順1）", () => {
  it("1960〜2025年の各年で、世界と国（日本・アメリカ・中国・韓国・ドイツ）の指標がデータの値と一致する", () => {
    for (const record of records) {
      for (const series of countryIndicators) {
        const layer =
          series.place === "WORLD"
            ? record.state.world
            : record.state.countries[series.place as keyof typeof record.state.countries];
        const point = series.points.find((candidate) => candidate.year === record.year);
        const actual = layer.indicators[series.id];
        if (point === undefined) {
          expect(actual, `${series.id} ${record.year}`).toBeUndefined();
        } else {
          expect(actual, `${series.id} ${record.year}`).toStrictEqual({
            value: point.value,
            kind: point.kind,
          });
        }
      }
    }
  });

  it("1960〜2025年の各年で、宝塚市の指標がデータの値と一致し、ずれ度は 0（手順3）", () => {
    expect(regionIndicators.length).toBeGreaterThan(0);
    for (const record of records) {
      expect(record.state.region.deviation).toBe(0);
      for (const series of regionIndicators) {
        const point = series.points.find((candidate) => candidate.year === record.year);
        const actual = record.state.region.indicators[series.id];
        if (point === undefined) {
          expect(actual, `${series.id} ${record.year}`).toBeUndefined();
        } else {
          expect(actual, `${series.id} ${record.year}`).toStrictEqual({
            value: point.value,
            kind: point.kind,
          });
        }
      }
    }
  });

  it("宝塚市の人口は1960〜2025年のすべての年にある（P3 の完了条件）", () => {
    for (const record of records) {
      expect(record.state.region.indicators["jp-28214.population"], `${record.year}`).toBeDefined();
    }
  });
});
