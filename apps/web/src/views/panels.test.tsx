import { runSimulation, type YearRecord } from "@toki/engine";
import type { IndicatorSeries, SourceRecord } from "@toki/schema";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { loadSpilloverRules } from "../data/geoData";
import { loadSources, loadWorldData } from "../data/worldData";
import { IndicatorsPanel } from "./dashboard/IndicatorsPanel";
import { CreditsPanel } from "./dashboard/InfoPanels";
import { OverseasNewsPanel } from "./news/OverseasNewsPanel";
import { usCounterpart } from "./news/spillover";
import { FactCardsPanel } from "./timeline/FactCardsPanel";

const WORLD = loadWorldData();
const SOURCES = loadSources();
const META: ReadonlyMap<string, IndicatorSeries> = new Map(
  (WORLD.indicators ?? []).map((series) => [series.id, series]),
);
const records = runSimulation(
  {
    initial: {
      mode: "historical",
      futureScenario: "standard",
      birthYear: 1980,
      homePlace: "JP-28214",
      startYear: 1960,
      endYear: 2060,
    },
    seed: 1,
    choices: [],
  },
  WORLD,
);
function at(year: number): YearRecord {
  const record = records.find((r) => r.year === year);
  if (record === undefined) throw new Error(`${String(year)}年の記録がありません`);
  return record;
}

describe("画面の各欄（P6）", () => {
  it("出典の欄に、地図のデータ（地理院タイル・国土数値情報の境界と人口集中地区）のクレジットが出る（ルール7）", () => {
    const html = renderToString(<CreditsPanel sources={SOURCES} />);
    expect(html).toContain("地理院タイル");
    expect(html).toContain("KsjTmplt-N03-2025.html");
    expect(html).toContain("KsjTmplt-A16-2020.html");
  });

  it("海外ニュース：2008年は世界金融危機のカード、アメリカの指標の変化、波及ルールを出す", () => {
    const html = renderToString(
      <OverseasNewsPanel
        year={2008}
        state={at(2008).state}
        previous={at(2007).state}
        records={records}
        cards={WORLD.eventCards}
        rules={loadSpilloverRules()}
        meta={META}
      />,
    );
    expect(html).toContain("世界金融危機");
    expect(html).toContain("失業率");
    expect(html).toContain("前年から");
    expect(html).toContain("インターネット利用率");
    expect(html).toContain("検証済み");
    expect(html).toContain("日本が約");
  });

  it("波及ルールの日本の指標から、アメリカの同じ指標を探す", () => {
    expect(usCounterpart("jp.internet_users")).toBe("us.internet_users");
    expect(usCounterpart("jp.university_enrollment_rate")).toBe("us.college_enrollment_rate");
    const usIds = new Set(META.keys());
    for (const rule of loadSpilloverRules()) {
      const japanId = rule.affects[0]?.indicator ?? "";
      expect(usIds.has(usCounterpart(japanId)), rule.id).toBe(true);
    }
  });

  it("事実カード：その年までのカードを出典つきで出し、その年のものに印を付ける", () => {
    const sources: ReadonlyMap<string, SourceRecord> = new Map(SOURCES.map((s) => [s.id, s]));
    const html = renderToString(
      <FactCardsPanel cards={WORLD.eventCards} year={1995} sources={sources} />,
    );
    expect(html).toContain("阪神・淡路大震災");
    expect(html).toContain("この年の出来事");
    expect(html).toContain("出典：");
    expect(html).not.toContain("世界金融危機");
  });

  it("指標：史実の年は街・日本・アメリカの値に種類の札を付け、未来の年は公式推計とシナリオの札を付ける", () => {
    const past = at(2000).state;
    const html = renderToString(
      <IndicatorsPanel
        year={2000}
        placeName="宝塚市"
        region={past.region.indicators}
        japan={past.countries.JP.indicators}
        us={past.countries.US.indicators}
        world={past.world.indicators}
        meta={META}
      />,
    );
    expect(html).toContain("街（宝塚市）");
    expect(html).toContain("史実");
    const future = at(2045).state;
    const futureHtml = renderToString(
      <IndicatorsPanel
        year={2045}
        placeName="宝塚市"
        region={future.region.indicators}
        japan={future.countries.JP.indicators}
        us={future.countries.US.indicators}
        world={future.world.indicators}
        meta={META}
      />,
    );
    expect(futureHtml).toContain("公式推計");
    expect(futureHtml).toContain("シナリオ");
    expect(futureHtml).not.toContain("badge-fact");
  });
});
