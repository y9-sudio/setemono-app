/**
 * 実データでエンジンを回し、史実モードの手順1が世界・国レベルの指標をデータどおりに読むことを確かめる。
 * （マクロモデルの史実再現テスト（ルール4）は tests/calibration/ に P2 で足す）
 */
import { runSimulation } from "@toki/engine";
import { describe, expect, it } from "vitest";
import { loadCountryIndicators } from "../support/load-data";

const indicators = loadCountryIndicators();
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
  it("1960〜2025年の各年で、世界・日本・アメリカの指標がデータの値と一致する", () => {
    for (const record of records) {
      for (const series of indicators) {
        const layer =
          series.place === "WORLD"
            ? record.state.world
            : record.state.countries[series.place as "JP" | "US"];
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
});
