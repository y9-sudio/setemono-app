import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "./App";
import { loadSources, loadWorldData } from "./data/worldData";

describe("App", () => {
  it("実データでエンジンを回し、地図と、15歳の年の主人公・ゲームの決まり・各欄のタブを表示する", () => {
    const html = renderToString(<App />);
    expect(html).toContain("時の街（仮称）");
    expect(html).toContain("1995<!-- -->年");
    expect(html).toContain("高校生");
    expect(html).toContain("資源の配分");
    expect(html).toContain("ゲームの決まり");
    // 地図ビュー（サーバーでの描画では枠と凡例だけ。地図そのものはブラウザで描く）
    expect(html).toContain('aria-label="地図"');
    expect(html).toContain("人口集中地区：<!-- -->1995<!-- -->年の国勢調査");
    for (const tab of [
      "お金",
      "ズームイン",
      "年表",
      "事実カード",
      "海外ニュース",
      "指標",
      "世界",
      "セーブ",
      "決まり・出典",
    ]) {
      expect(html).toContain(`>${tab}</button>`);
    }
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
