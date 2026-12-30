import { runSimulation, type YearRecord } from "@toki/engine";
import type { IndicatorSeries, InitialConditions, SourceRecord } from "@toki/schema";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { loadSpilloverRules } from "../data/geoData";
import { loadLeadLags, loadSources, loadWorldData } from "../data/worldData";
import { EraNotice, LockedNotice } from "./dashboard/EraNotice";
import { IndicatorsPanel } from "./dashboard/IndicatorsPanel";
import { TownIndustryPanel } from "./dashboard/TownIndustryPanel";
import { markRows, townIndustryCards, workerPoints, workerRuns } from "./dashboard/townIndustry";
import { CreditsPanel } from "./dashboard/InfoPanels";
import { OverseasNewsPanel } from "./news/OverseasNewsPanel";
import { usCounterpart } from "./news/spillover";
import { cardPlaceName } from "../game/homePlaces";
import { FactCardsPanel } from "./timeline/FactCardsPanel";
import { InfluencePanel } from "./influence/InfluencePanel";
import { ComparePanel } from "./compare/ComparePanel";
import { TownView } from "./town/TownView";
import { WorldSettingsPanel } from "./world/WorldSettingsPanel";

const WORLD = await loadWorldData(["JP-28214"]);
const SOURCES = loadSources();
const META: ReadonlyMap<string, IndicatorSeries> = new Map(
  (WORLD.indicators ?? []).map((series) => [series.id, series]),
);
const INITIAL: InitialConditions = {
  mode: "historical",
  futureScenario: "standard",
  birthYear: 1980,
  homePlace: "JP-28214",
  startYear: 1960,
  endYear: 2100,
};
const records = runSimulation(
  {
    initial: INITIAL,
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
        leadLags={loadLeadLags()}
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

  it("海外ニュース：中国・韓国・ドイツを選ぶと、主な指標と日本との先行・遅れを出す（P19）", () => {
    const show = (country: "CN" | "KR" | "DE", year: number) =>
      renderToString(
        <OverseasNewsPanel
          year={year}
          state={at(year).state}
          previous={at(year - 1).state}
          records={records}
          cards={WORLD.eventCards}
          rules={loadSpilloverRules()}
          leadLags={loadLeadLags()}
          meta={META}
          initialCountry={country}
        />,
      ).replaceAll("<!-- -->", "");
    const korea = show("KR", 1997);
    expect(korea).toContain("韓国：韓国の通貨危機");
    expect(korea).toContain("日本が約24年先行");
    expect(korea).toContain("861.6兆ウォン");
    expect(korea).toContain("1973年：");
    expect(korea).toContain("韓国の景気が日本に届く道");
    expect(korea).toContain("0.57%");
    expect(korea).toContain("計算しません");
    expect(korea).toContain("確かめられませんでした");
    expect(korea).not.toContain("アメリカから日本への波及");
    expect(show("DE", 2020)).toContain("ほぼ同時");
    const china = show("CN", 2050);
    expect(china).toContain("シナリオ");
    expect(china).toContain("公式推計");
    expect(china).not.toContain("NaN");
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
      <FactCardsPanel
        cards={WORLD.eventCards}
        year={1995}
        sources={sources}
        homePlace="JP-28204"
      />,
    );
    // 舞台の街のカードを出し、周りの市のカードは「周りの市の出来事も見る」を選ぶまで出さない（P12）
    expect(html).toContain("阪神・淡路大震災の西宮市の被害");
    expect(html).not.toContain("阪神・淡路大震災の宝塚市の被害");
    expect(html).toContain("阪神・淡路大震災");
    expect(html).toContain("この年の出来事");
    expect(html).toContain("出典：");
    expect(html).not.toContain("世界金融危機");
  });

  it("街の産業：工場で働く人のグラフと、産業の出来事のカードを、その年までの分だけ並べる（P22）", () => {
    const sources: ReadonlyMap<string, SourceRecord> = new Map(SOURCES.map((s) => [s.id, s]));
    const show = (year: number) =>
      renderToString(
        <TownIndustryPanel
          homePlace="JP-28214"
          year={year}
          cards={WORLD.eventCards}
          meta={META}
          sources={sources}
        />,
      ).replaceAll("<!-- -->", "");
    const later = show(2005);
    expect(later).toContain("宝塚市の工場などで働く人");
    expect(later).toContain("[1] 宝塚ファミリーランドが閉園する");
    expect(later).toContain("出典：");
    expect(later).toContain("大型店の出店の決まりが変わる");
    expect(later).toContain("とは限りません");
    const before = show(2002);
    expect(before).not.toContain("宝塚ファミリーランドが閉園する");
    expect(before).toContain("産業の出来事のカードはありません");
    // 統計が始まる前の年は、グラフの代わりに理由を書く
    expect(show(1970)).not.toContain("<svg");
    expect(show(1970)).toContain("1980年から");
  });

  it("街の産業：カードは古い順で、街と県のものと、全国のものに分ける。働く人の数は実績だけを使う（P22）", () => {
    const { local, national } = townIndustryCards(WORLD.eventCards, "JP-27140", 2025);
    expect(local.map(({ date }) => date)).toStrictEqual(local.map(({ date }) => date).toSorted());
    expect(local.map(({ id }) => id)).toContain("jp-27140-1990-sakai-blast-furnace-stopped");
    expect(local.every(({ place }) => ["JP-27140", "JP-27"].includes(place))).toBe(true);
    expect(national.every(({ place }) => place === "JP")).toBe(true);
    const points = workerPoints(META.get("jp-28214.manufacturing_workers"), 1990);
    expect(points.at(0)?.year).toBe(1980);
    expect(points.at(-1)?.year).toBe(1990);
    expect(workerPoints(undefined, 1990)).toStrictEqual([]);
    // 値のない年が2年以上続くところで、線を分ける
    const runs = workerRuns([2000, 2001, 2003, 2006].map((year) => ({ year, value: 1 })));
    expect(runs.map((run) => run.map(({ year }) => year))).toStrictEqual([
      [2000, 2001, 2003],
      [2006],
    ]);
    // 近い番号は下の段へ
    expect(markRows([0, 10, 40], 22)).toStrictEqual([0, 1, 0]);
  });

  it("事実カード：場所は、コードではなく名前で出す（世界・国・すべての都道府県・市区町。P17）", () => {
    for (const { place } of WORLD.eventCards) {
      expect(cardPlaceName(place), place).not.toMatch(/^(WORLD|US|JP)/);
    }
    expect(cardPlaceName("JP-01")).toBe("北海道");
    expect(cardPlaceName("JP-13108")).toBe("江東区");
  });

  it("指標：史実の年は街・日本・アメリカの値に種類の札を付け、未来の年は公式推計とシナリオの札を付ける", () => {
    const past = at(2000).state;
    const html = renderToString(
      <IndicatorsPanel
        year={2000}
        placeName="宝塚市"
        region={past.region.indicators}
        regionBase={past.region.base}
        japan={past.countries.JP.indicators}
        us={past.countries.US.indicators}
        others={past.countries}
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
        regionBase={future.region.base}
        japan={future.countries.JP.indicators}
        us={future.countries.US.indicators}
        others={future.countries}
        world={future.world.indicators}
        meta={META}
      />,
    );
    expect(futureHtml).toContain("公式推計");
    expect(futureHtml).toContain("シナリオ");
    expect(futureHtml).not.toContain("badge-fact");
  });
});

describe("前史の年の説明（P11）", () => {
  const early = runSimulation(
    { initial: { ...INITIAL, birthYear: 1925, startYear: 1925 }, seed: 1, choices: [] },
    WORLD,
  );
  const notice = (year: number) => {
    const record = early.find((r) => r.year === year);
    if (record === undefined) throw new Error(`${String(year)}年の記録がありません`);
    return renderToString(<EraNotice protagonist={record.state.protagonist} year={year} />);
  };

  it("戦争の時代は、省いていることを伝える。お金は1946年までデータなし。1960年は何も出さない", () => {
    expect(notice(1941)).toContain("ゲームでは省いています");
    expect(notice(1941)).toContain("昔の学校");
    expect(notice(1946)).toContain("お金はデータなし");
    expect(notice(1946)).not.toContain("戦争の時代");
    expect(notice(1960)).toBe("");
  });

  it("始まりの年より前の年は、選べない理由を出す", () => {
    const html = renderToString(<LockedNotice playFromYear={1960} onYear={() => undefined} />);
    expect(html).toContain("変えられません");
  });
});

describe("世界の設定と分岐の比較（P7）", () => {
  const cards = new Map(WORLD.eventCards.map((card) => [card.id, card]));

  it("未来シナリオ3本・モード・架空波及の欄を出す。改変世界モードでは分岐点と入力の書き換えも出す", () => {
    const props = {
      scenarios: WORLD.scenarios ?? [],
      branchPoints: WORLD.branchPoints ?? [],
      spilloverRules: WORLD.spilloverRules ?? [],
      cards,
      onApply: () => null,
    };
    const base = {
      mode: "historical",
      futureScenario: "standard",
      birthYear: 1980,
      homePlace: "JP-28214",
      startYear: 1960,
      endYear: 2100,
    } as const;
    const html = renderToString(<WorldSettingsPanel initial={base} {...props} />);
    for (const text of [
      "楽観",
      "標準",
      "悲観",
      "史実モード",
      "改変世界モード",
      "架空波及シミュレーション",
      "海外の景気が日本に届く強さ",
    ]) {
      expect(html).toContain(text);
    }
    expect(html).not.toContain("プラザ合意がない");
    const cf = renderToString(
      <WorldSettingsPanel
        initial={{
          ...base,
          mode: "counterfactual",
          world: { branchPoints: [{ id: "no-plaza-accord", strength: 0.5 }] },
        }}
        {...props}
      />,
    );
    expect(cf).toContain("プラザ合意がない");
    expect(cf).toContain("中国で大きな不況が起きる");
    expect(cf).toContain("手本にした出来事");
    expect(cf).toContain("強さ <!-- -->50<!-- -->%");
    expect(cf).toContain("入力の書き換え");
  });

  it("2つの計算を並べ、分かれた年と表を出す", () => {
    const plaza = runSimulation(
      {
        initial: {
          mode: "counterfactual",
          futureScenario: "standard",
          birthYear: 1980,
          homePlace: "JP-28214",
          startYear: 1960,
          endYear: 2100,
          world: { branchPoints: [{ id: "no-plaza-accord", strength: 1 }] },
        },
        seed: 1,
        choices: [],
      },
      WORLD,
    );
    const html = renderToString(
      <ComparePanel
        candidates={[
          { id: "a", label: "史実", detail: "史実モード" },
          { id: "b", label: "プラザ合意なし", detail: "改変世界モード" },
        ]}
        initialA="a"
        initialB="b"
        meta={META}
        resolve={(id) => ({ records: id === "a" ? records : plaza, error: null })}
      />,
    );
    expect(html).toContain("1986<!-- -->年に分岐");
    expect(html).toContain("主人公の貯金");
    expect(html).toContain("円ドル相場");
    // 改変・シナリオの区間は破線
    expect(html).toContain('stroke-dasharray="5 4"');
    expect(html).toContain("（分岐）");
  });
});

describe("街並みビュー（第2段階）", () => {
  const render = (year: number) =>
    renderToString(
      <TownView
        ctx={{ initial: INITIAL, seed: 1, data: WORLD, lifeEventRules: [] }}
        records={records}
        year={year}
        protagonist={at(year).state.protagonist}
        cards={WORLD.eventCards}
        meta={META}
        placeName="宝塚市"
        lastYear={2100}
        onYear={() => undefined}
      />,
    );

  it("模型ごとの元の値と種類、実際の街の再現ではないことを出す（ルール2）", () => {
    const html = render(1995);
    expect(html).toContain("実際の街路や建物の場所ではありません");
    expect(html).toContain("71,363世帯");
    expect(html).toContain("全壊 3,559棟、半壊 9,313棟");
    expect(html).toContain("阪神・淡路大震災の宝塚市の被害");
    expect(html).toContain("データなし");
  });

  it("未来の年は、公式推計・延長とシナリオの札を出す", () => {
    expect(render(2050)).toContain("badge-projection");
    expect(render(2050)).toContain("badge-scenario");
    expect(render(2060)).toContain("badge-extrapolation");
  });
});

describe("街への影響（D8）", () => {
  const acted = runSimulation(
    { initial: INITIAL, seed: 1, choices: [{ year: 2000, townAction: "greenery" }] },
    WORLD,
  );
  const of = (year: number): YearRecord => {
    const record = acted.find((r) => r.year === year);
    if (record === undefined) throw new Error(`${String(year)}年の記録がありません`);
    return record;
  };
  const ctx = { initial: INITIAL, seed: 1, data: WORLD, lifeEventRules: [] };

  it("ずれ度・上限のもとになった市・ゲームの決まりを出し、できない働きかけは押せない", () => {
    const html = renderToString(
      <InfluencePanel
        ctx={ctx}
        start={of(2019).state}
        record={of(2020)}
        records={acted}
        choice={undefined}
        placeName="宝塚市"
        onAction={() => undefined}
        onBusiness={() => null}
      />,
    );
    expect(html).toContain("史実からのずれ度");
    expect(html).toContain("川西市");
    expect(html).toContain("badge-game");
    expect(html).toContain("できる立場：");
    expect(html).toContain("統計の平均の年収のまま");
  });

  it("主人公の影響で変わった指標は、影響がないときの値も並べる", () => {
    const { region, countries, world } = of(2020).state;
    expect(Object.keys(region.base).length).toBeGreaterThan(0);
    const html = renderToString(
      <IndicatorsPanel
        year={2020}
        placeName="宝塚市"
        region={region.indicators}
        regionBase={region.base}
        japan={countries.JP.indicators}
        us={countries.US.indicators}
        others={countries}
        world={world.indicators}
        meta={META}
      />,
    );
    expect(html).toContain("主人公の影響がなければ");
    expect(html).toContain("badge-counterfactual");
  });
});
