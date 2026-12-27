import { runSimulation } from "@toki/engine";
import type { InitialConditions } from "@toki/schema";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { loadWorldData } from "../../data/worldData";
import { lifetimeComparisons, milestones } from "./lifeSummary";
import { LifeSummaryPanel } from "./LifeSummaryPanel";

const WORLD = loadWorldData();
const INITIAL: InitialConditions = {
  mode: "historical",
  futureScenario: "standard",
  birthYear: 1960,
  homePlace: "JP-28214",
  startYear: 1960,
  endYear: 2100,
};
const records = runSimulation({ initial: INITIAL, seed: 1, choices: [] }, WORLD);
const ctx = { initial: INITIAL, seed: 1, data: WORLD, lifeEventRules: [] };

describe("人生のまとめ（P10）", () => {
  it("節目を年の順に拾い、働き始めと引退が入る", () => {
    const list = milestones(records);
    expect(list.map((item) => item.year)).toStrictEqual(
      list.map((item) => item.year).toSorted((a, b) => a - b),
    );
    expect(list.some((item) => item.text.startsWith("働き始める"))).toBe(true);
    expect(list.find((item) => item.text === "引退する")?.age).toBe(65);
  });

  it("一生ぶんの多数派との比較は、未来の値を含むので史実の札にしない", () => {
    const pay = lifetimeComparisons(records).find((item) => item.metric.startsWith("年収"));
    expect(pay?.kind).toBe("fact");
    const later = runSimulation(
      { initial: { ...INITIAL, birthYear: 1990 }, seed: 1, choices: [] },
      WORLD,
    );
    const future = lifetimeComparisons(later).find((item) => item.metric.startsWith("年収"));
    expect(future?.kind).toBe("scenario");
  });

  it("まとめに、寿命の比較・歩み・街への影響を出す", () => {
    const deathYear = records.at(-1)?.state.protagonist.deathYear;
    if (deathYear === undefined || deathYear === null) throw new Error("亡くなっていません");
    const html = renderToString(
      <LifeSummaryPanel
        ctx={ctx}
        records={records}
        year={deathYear}
        placeName="宝塚市"
        onYear={() => undefined}
      />,
    );
    expect(html).toContain("人生のまとめ");
    expect(html).toContain("65歳まで生きた人のうち");
    expect(html).toContain("史実（未来は推計）のままでした");
    expect(html).toContain("引退する");
  });
});
