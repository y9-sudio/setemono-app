import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App, Game } from "./App";
import { loadSources, loadWorldData } from "./data/worldData";
import { HOME_PLACES } from "./game/homePlaces";

describe("App", () => {
  it("実データでエンジンを回し、地図と、15歳の年の主人公・ゲームの決まり・各欄のタブを表示する", async () => {
    const html = renderToString(<Game firstWorld={await loadWorldData(["JP-28214"])} />);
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
  it("読み込みが終わるまでは、読み込み中と表示する", () => {
    expect(renderToString(<App />)).toContain("データを読み込んでいます");
  });

  it("選んだ舞台の分だけを読み込み、舞台を足せる（P16）", async () => {
    const regional = async (places: string[]) => {
      const world = await loadWorldData(places);
      const found = [
        ...(world.indicators ?? []).map(({ id }) => id),
        ...(world.projections ?? []).map(({ baseIndicator }) => baseIndicator),
      ]
        .flatMap((id) => /^jp-\d{5}/.exec(id) ?? [])
        .map((id) => id.toUpperCase());
      expect(world.influenceLimits?.map(({ place }) => place).toSorted()).toStrictEqual(places);
      return [...new Set(found)].toSorted();
    };
    expect(await regional(["JP-28214"])).toStrictEqual(["JP-28214"]);
    expect(await regional(["JP-28214", "JP-43404"])).toStrictEqual(["JP-28214", "JP-43404"]);
  });

  it("どの舞台にも、データのフォルダがある（P16）", async () => {
    const world = await loadWorldData(HOME_PLACES.map(({ id }) => id));
    const places = new Set(world.indicators?.map(({ place }) => place));
    for (const { id } of HOME_PLACES) expect(places.has(id), id).toBe(true);
  });

  it("data/ の指標・制度・断面の表・出典をスキーマで検証して読み込む", async () => {
    const world = await loadWorldData(["JP-28214"]);
    expect(world.indicators?.length).toBeGreaterThan(20);
    expect(world.indicators?.map(({ id }) => id)).toContain("world.crude_oil_price");
    expect(world.rules?.map((rule) => rule.id)).toContain("jp.income_tax");
    expect(world.tables?.map((table) => table.id)).toContain("jp.annual_earnings_by_age_education");
    expect(world.eventCards.length).toBeGreaterThan(0);
    expect(loadSources().length).toBeGreaterThan(0);
  });
});
