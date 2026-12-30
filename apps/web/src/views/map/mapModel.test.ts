import {
  createUnbornProtagonist,
  type ProtagonistState,
  type SimulationContext,
} from "@toki/engine";
import type { EventCard, GeoLayer } from "@toki/schema";
import { HOME_PLACES } from "../../game/homePlaces";
import { beforeAll, describe, expect, it } from "vitest";
import { loadGeoLayer } from "../../data/geoData";
import { loadWorldData } from "../../data/worldData";
import {
  colorOf,
  didYearFor,
  eventMarkers,
  groupMarkers,
  gsiDemToTerrarium,
  heightOf,
  homeMarker,
  landPriceStates,
  NO_DATA_COLOR,
  positionOf,
} from "./mapModel";

const WORLD = await loadWorldData(HOME_PLACES.map(({ id }) => id));
const ctx: SimulationContext = {
  initial: {
    mode: "historical",
    futureScenario: "standard",
    birthYear: 1980,
    homePlace: "JP-28214",
    startYear: 1960,
    endYear: 2100,
  },
  seed: 1,
  data: WORLD,
  lifeEventRules: [],
};

let boundaries: GeoLayer;
beforeAll(async () => {
  boundaries = await loadGeoLayer("municipal_boundaries");
});

function terrariumHeight(r: number, g: number, b: number): number {
  return r * 256 + g + b / 256 - 32768;
}

describe("地理院の標高タイル → Terrarium", () => {
  it("正の高さ・負の高さ・値なし（海など）を変換する", () => {
    // 1234.56m：x ＝ 123456 ＝ 1×65536 ＋ 226×256 ＋ 64
    // −10m：x ＝ 2²⁴ − 1000 ＝ 255×65536 ＋ 252×256 ＋ 24
    // 値なし：x ＝ 2²³ ＝ (128, 0, 0)
    const pixels = new Uint8ClampedArray([1, 226, 64, 255, 255, 252, 24, 255, 128, 0, 0, 255]);
    gsiDemToTerrarium(pixels);
    expect(terrariumHeight(pixels[0] ?? 0, pixels[1] ?? 0, pixels[2] ?? 0)).toBeCloseTo(1234.56, 1);
    expect(terrariumHeight(pixels[4] ?? 0, pixels[5] ?? 0, pixels[6] ?? 0)).toBeCloseTo(-10, 1);
    expect(terrariumHeight(pixels[8] ?? 0, pixels[9] ?? 0, pixels[10] ?? 0)).toBe(0);
  });
});

describe("地価の高さと色（表示の決まり）", () => {
  it("高さは地価の平方根に比例し、色は史実とシナリオで分ける", () => {
    expect(heightOf(160_000)).toBe(1200);
    expect(heightOf(-5)).toBe(0);
    expect(colorOf(160_000, "fact")).toBe("#fe9929");
    expect(colorOf(160_000, "scenario")).not.toBe(colorOf(160_000, "fact"));
  });

  it("1995年の宝塚市は史実の地価、2040年はシナリオ、1980年はデータなし（地価は1983年から）", () => {
    const at = (year: number) =>
      landPriceStates(ctx, boundaries, year).find((state) => state.code === "JP-28214");
    expect(at(1995)).toMatchObject({ kind: "fact" });
    expect(at(1995)?.value).toBeGreaterThan(0);
    expect(at(2040)).toMatchObject({ kind: "scenario" });
    expect(at(1980)).toMatchObject({ value: null, kind: null, color: NO_DATA_COLOR, height: 0 });
  });
});

describe("人口集中地区の年", () => {
  it("その年までで一番新しい国勢調査。1995年より前は出さない", () => {
    expect(didYearFor(1994)).toBeNull();
    expect(didYearFor(1995)).toBe(1995);
    expect(didYearFor(2009)).toBe(2005);
    expect(didYearFor(2050)).toBe(2020);
  });

  it("各年のデータを読み込める（1995〜2020年）", async () => {
    const layer = await loadGeoLayer("did_2020");
    expect(layer.referenceDate).toBe("2020-10-01");
    await expect(loadGeoLayer("did_1990")).rejects.toThrow("ありません");
  });
});

describe("印の位置", () => {
  it("市区町村はその重心、都道府県はその市区町村の範囲の中心、国・世界は地図に出さない", () => {
    const takarazuka = positionOf(boundaries, "JP-28214");
    expect(takarazuka?.[0]).toBeCloseTo(135.34, 1);
    const hyogo = positionOf(boundaries, "JP-28");
    expect(hyogo?.[0]).toBeGreaterThan(134);
    expect(hyogo?.[0]).toBeLessThan(136);
    expect(positionOf(boundaries, "JP")).toBeNull();
    // 大阪市は24区の重心の平均
    const osaka = positionOf(boundaries, "JP-27100");
    expect(osaka?.[0]).toBeCloseTo(135.5, 1);
    expect(osaka?.[1]).toBeCloseTo(34.68, 1);
    // 神戸市は9区、京都市は11区の重心の平均。京都市は、北の山ではなく市街地の近くになる（P15）
    const kobe = positionOf(boundaries, "JP-28100");
    expect(kobe?.[0]).toBeCloseTo(135.13, 1);
    expect(kobe?.[1]).toBeCloseTo(34.72, 1);
    const kyoto = positionOf(boundaries, "JP-26100");
    expect(kyoto?.[0]).toBeCloseTo(135.72, 1);
    expect(kyoto?.[1]).toBeCloseTo(35.02, 1);
    for (const { id } of HOME_PLACES) expect(positionOf(boundaries, id), id).not.toBeNull();
    expect(positionOf(boundaries, "WORLD")).toBeNull();
  });

  it("地域・市区町村の出来事だけを、その年までのものを出す（その年のものを目立たせる）", () => {
    const markers = eventMarkers(WORLD.eventCards, boundaries, 1995, "JP-28214");
    const ids = markers.map((marker) => marker.id);
    expect(ids).toContain("jp-28214-1995-earthquake-damage");
    expect(ids).toContain("jp-28214-1970-nakayamadai-new-town");
    expect(ids.some((id) => id.startsWith("world-"))).toBe(false);
    expect(markers.find((m) => m.id === "jp-28214-1995-earthquake-damage")?.current).toBe(true);
    // 周りの市のその年の出来事は、点だけ（名札なし。P12）
    expect(markers.find((m) => m.id === "jp-28204-1995-earthquake-damage")?.current).toBe(false);
    // 一番古い地域のカードは、最初に市になった1889年の各市（境界は区ごとの市もあり、印は各区の重心の平均に出す。P13・P15・P16）
    expect(eventMarkers(WORLD.eventCards, boundaries, 1888, "JP-28214")).toStrictEqual([]);
    expect(
      eventMarkers(WORLD.eventCards, boundaries, 1916, "JP-28214")
        .map(({ id }) => id)
        .toSorted(),
    ).toStrictEqual([
      "jp-04100-1889-sendai-city-founded",
      "jp-08201-1889-mito-city-founded",
      "jp-09201-1896-utsunomiya-city-founded",
      "jp-10201-1892-maebashi-city-founded",
      "jp-14100-1889-yokohama-city-founded",
      "jp-15100-1889-niigata-city-founded",
      "jp-22100-1889-shizuoka-city-founded",
      "jp-22130-1911-hamamatsu-city-founded",
      "jp-23100-1889-nagoya-city-founded",
      "jp-25201-1898-otsu-city-founded",
      "jp-26100-1889-kyoto-city-founded",
      "jp-27100-1889-osaka-city-founded",
      "jp-27140-1889-sakai-city-founded",
      "jp-28100-1889-kobe-city-founded",
      "jp-28202-1916-amagasaki-city-founded",
      "jp-29201-1898-nara-city-founded",
      "jp-30201-1889-wakayama-city-founded",
      "jp-33100-1889-okayama-city-founded",
      "jp-34100-1889-hiroshima-city-founded",
      "jp-40130-1889-fukuoka-city-founded",
      "jp-40203-1889-kurume-city-founded",
      "jp-43100-1889-kumamoto-city-founded",
    ]);
  });

  it("主人公の住まいは、家を買うまでは舞台の市、買った後は買った家の市区町村", () => {
    const unborn = createUnbornProtagonist(1980);
    expect(homeMarker(boundaries, unborn, "JP-28214")).toBeNull();
    const living: ProtagonistState = { ...unborn, stage: "working", age: 30 };
    expect(homeMarker(boundaries, living, "JP-28214")?.label).toBe("主人公の住まい");
    const owner = {
      ...living,
      home: {
        purchaseYear: 2010,
        purchase: { place: "JP-13101" },
      },
    } as unknown as ProtagonistState;
    const marker = homeMarker(boundaries, owner, "JP-28214");
    expect(marker?.label).toBe("主人公の家（2010年に購入）");
    expect(marker?.position).toStrictEqual(positionOf(boundaries, "JP-13101"));
  });

  it("同じ場所の印は1つにまとめ、住まい → その年の出来事 → 前の出来事の順に並べる", () => {
    const cards = WORLD.eventCards.filter((card: EventCard) => card.place === "JP-28214");
    const markers = eventMarkers(cards, boundaries, 1995, "JP-28214");
    const living: ProtagonistState = {
      ...createUnbornProtagonist(1980),
      stage: "high_school",
      age: 15,
    };
    const home = homeMarker(boundaries, living, "JP-28214");
    const groups = groupMarkers(home === null ? markers : [...markers, home]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.markers.map((m) => m.kind)[0]).toBe("home");
    expect(groups[0]?.markers[1]?.current).toBe(true);
  });
});
