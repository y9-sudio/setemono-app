import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "./App";
import { loadSources, loadWorldData } from "./data/worldData";

describe("App", () => {
  it("実データでエンジンを回し、15歳の年の主人公と、ゲームの決まり・出典を表示する", () => {
    const html = renderToString(<App />);
    expect(html).toContain("時の街（仮称）");
    expect(html).toContain("1995<!-- -->年");
    expect(html).toContain("高校生");
    expect(html).toContain("資源の配分");
    expect(html).toContain("ゲームの決まり");
    expect(html).toContain("データの出典");
    expect(html).not.toContain("計算できませんでした");
  });
});

describe("データの読み込み", () => {
  it("data/ の指標・制度・断面の表・出典をスキーマで検証して読み込む", () => {
    const world = loadWorldData();
    expect(world.indicators?.length).toBeGreaterThan(20);
    expect(world.rules?.map((rule) => rule.id)).toContain("jp.income_tax");
    expect(world.tables?.map((table) => table.id)).toContain("jp.annual_earnings_by_age_education");
    expect(world.eventCards.length).toBeGreaterThan(0);
    expect(loadSources().length).toBeGreaterThan(0);
  });
});
