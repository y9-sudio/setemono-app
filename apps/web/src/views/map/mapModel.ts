import {
  isInHomeTown,
  concernsRegion,
  LAND_PRICE_TABLE_ID,
  landPriceAt,
  placeSeriesAt,
  type GameState,
  type ProtagonistState,
  type SimulationContext,
} from "@toki/engine";
import type { DataKind, EventCard, GeoLayer } from "@toki/schema";

/**
 * 地図ビュー（P6）の中身を、その年の値から作る純粋な関数。地図のライブラリ（MapLibre）には依存しない。
 *
 * 地価の高さと色は「表示の決まり」（統計の事実ではなく、見せ方の設定）。地価の値そのものは出典つきの
 * データ（2026年以降はシナリオ）で、種類（fact / scenario）を一緒に返して画面で区別する（ルール2）。
 */

/** 表示の決まり：地価（円/m²）の平方根 × この値 ＝ 立ち上げる高さ（m）。宝塚市（約15万円/m²）で約1.2km、千代田区（約300万円/m²）で約5.2km */
export const HEIGHT_PER_SQRT_YEN = 3;

/** 表示の決まり：地価の色分けの境目（円/m²）と色。色は薄い黄色から濃い赤へ */
export const PRICE_COLOR_STOPS: readonly (readonly [number, string])[] = [
  [0, "#fff7bc"],
  [30_000, "#fee391"],
  [80_000, "#fec44f"],
  [150_000, "#fe9929"],
  [300_000, "#ec7014"],
  [600_000, "#cc4c02"],
  [1_200_000, "#8c2d04"],
];
/** シナリオ（データの最後の年より後に延ばした値）の色。史実と見分けるため紫系にする */
export const SCENARIO_COLOR_STOPS: readonly (readonly [number, string])[] = [
  [0, "#f2f0f7"],
  [80_000, "#cbc9e2"],
  [300_000, "#9e9ac8"],
  [1_200_000, "#6a51a3"],
];
export const NO_DATA_COLOR = "#d0d4d9";

export function heightOf(pricePerM2: number): number {
  return Math.round(Math.sqrt(Math.max(0, pricePerM2)) * HEIGHT_PER_SQRT_YEN);
}

export function colorOf(pricePerM2: number, kind: DataKind): string {
  const stops = kind === "fact" ? PRICE_COLOR_STOPS : SCENARIO_COLOR_STOPS;
  let color = stops[0]?.[1] ?? NO_DATA_COLOR;
  for (const [threshold, stopColor] of stops) {
    if (pricePerM2 >= threshold) color = stopColor;
  }
  return color;
}

export interface LandPriceState {
  readonly code: string;
  readonly value: number | null;
  readonly kind: DataKind | null;
  /** 主人公の影響（D8）で、もとの値から変わっているか */
  readonly altered: boolean;
  /** データの最後の年より後に、仮定で延ばした値か */
  readonly extended: boolean;
  readonly height: number;
  readonly color: string;
}

/**
 * その年の市区町村ごとの地価（データがない年・市区町村は value: null）。state（その年の状態）を渡すと、
 * 舞台の市に主人公の影響（D8）を反映する。色の系統（史実か未来か）は、もとの値の種類で決める。
 */
export function landPriceStates(
  ctx: SimulationContext,
  boundaries: GeoLayer,
  year: number,
  state?: GameState,
): LandPriceState[] {
  return boundaries.features.map((feature) => {
    const code = feature.properties.code;
    const original = placeSeriesAt(ctx, LAND_PRICE_TABLE_ID, code, year);
    const point = landPriceAt(ctx, code, year, state);
    if (point === undefined || original === undefined) {
      return {
        code,
        value: null,
        kind: null,
        altered: false,
        extended: false,
        height: 0,
        color: NO_DATA_COLOR,
      };
    }
    return {
      code,
      value: point.value,
      kind: point.kind,
      altered: point.value !== original.value,
      extended: original.kind !== "fact",
      height: heightOf(point.value),
      color: colorOf(point.value, original.kind),
    };
  });
}

/** 人口集中地区のデータがある国勢調査の年（1990年以前は利用条件で同梱できない。data/TODO.md）。 */
export const DID_YEARS = [1995, 2000, 2005, 2010, 2015, 2020] as const;
export type DidYear = (typeof DID_YEARS)[number];

/** その年に表示する人口集中地区の年（その年までで一番新しい国勢調査）。1995年より前は null。 */
export function didYearFor(year: number): DidYear | null {
  let found: DidYear | null = null;
  for (const censusYear of DID_YEARS) {
    if (censusYear <= year) found = censusYear;
  }
  return found;
}

export type Position = readonly [number, number];

/**
 * 場所コードの印の位置。市区町村はその重心、都道府県はその市区町村の範囲の中心。政令指定都市
 * （区の境界だけがある）は、各区の重心の平均（範囲の中心にすると、京都市は北の山の中になる。P15）。地図にない場所は null。
 */
export function positionOf(boundaries: GeoLayer, place: string): Position | null {
  const exact = boundaries.features.find((feature) => feature.properties.code === place);
  if (exact?.properties.center !== undefined) return exact.properties.center;
  const isPrefecture = /^JP-\d{2}$/.test(place);
  const parts = boundaries.features.filter(({ properties: { code } }) =>
    isPrefecture ? code.startsWith(place) : isInHomeTown(code, place),
  );
  if (!isPrefecture) {
    const centers = parts.flatMap(({ properties: { center } }) =>
      center === undefined ? [] : [center],
    );
    if (centers.length === 0) return null;
    const mean = (axis: 0 | 1) => centers.reduce((sum, c) => sum + c[axis], 0) / centers.length;
    return [mean(0), mean(1)];
  }
  const boxes = parts.flatMap((feature) =>
    feature.properties.bbox === undefined ? [] : [feature.properties.bbox],
  );
  if (boxes.length === 0) return null;
  const west = Math.min(...boxes.map((b) => b[0]));
  const south = Math.min(...boxes.map((b) => b[1]));
  const east = Math.max(...boxes.map((b) => b[2]));
  const north = Math.max(...boxes.map((b) => b[3]));
  return [(west + east) / 2, (south + north) / 2];
}

export interface MapMarker {
  readonly id: string;
  readonly position: Position;
  readonly label: string;
  readonly kind: "event" | "home";
  /** 出来事の年（その年の出来事か、前の年までの出来事か） */
  readonly current: boolean;
  readonly dataKind?: DataKind;
}

function cardYear(card: EventCard): number {
  return Number(card.date.slice(0, 4));
}

/**
 * 地図に出す出来事カードの印（地域・市区町村の層だけ。世界・国の出来事は場所が一点に決まらないので、
 * 地図には出さずに「事実カード」「海外ニュース」の欄に出す）。その年までのカードを出し、その年のものを目立たせる。
 * 目立たせる（名札を出す）のは舞台の街にかかわるものだけ。周りの市のものは点だけにする（重なって読めなくなるため。P12）。
 */
export function eventMarkers(
  cards: readonly EventCard[],
  boundaries: GeoLayer,
  year: number,
  homePlace: string,
): MapMarker[] {
  return cards
    .filter((card) => (card.layer === "region" || card.layer === "local") && cardYear(card) <= year)
    .flatMap((card) => {
      const position = positionOf(boundaries, card.place);
      if (position === null) return [];
      return [
        {
          id: card.id,
          position,
          label: `${cardYear(card)}年 ${card.title}`,
          kind: "event" as const,
          current: cardYear(card) === year && concernsRegion(card.place, homePlace),
          dataKind: card.kind,
        },
      ];
    })
    .toSorted((a, b) => Number(a.current) - Number(b.current));
}

/**
 * 主人公の住まいの印。家を買っていれば買った家の市区町村、そうでなければ舞台の市町（初期条件の場所）。
 * 勤め先は人生モデルに場所がない（勤め先の企業規模・雇用形態だけを持つ）ので、地図には出さない。
 */
export function homeMarker(
  boundaries: GeoLayer,
  protagonist: ProtagonistState,
  homePlace: string,
): MapMarker | null {
  if (protagonist.stage === "unborn" || protagonist.stage === "deceased") return null;
  const place = protagonist.home?.purchase.place ?? homePlace;
  const position = positionOf(boundaries, place);
  if (position === null) return null;
  const label =
    protagonist.home === null
      ? "主人公の住まい"
      : `主人公の家（${protagonist.home.purchaseYear}年に購入）`;
  return { id: "protagonist-home", position, label, kind: "home", current: true };
}

/**
 * 地理院の標高タイル（PNG）の画素を、MapLibre が読める Terrarium 形式に書き換える（その場で書き換える）。
 * 地理院：x ＝ 2¹⁶R ＋ 2⁸G ＋ B。x ＜ 2²³ なら x×0.01m、x ＞ 2²³ なら (x−2²⁴)×0.01m、x ＝ 2²³ は値なし（海など）。
 * Terrarium：高さ ＝ R×256 ＋ G ＋ B÷256 − 32768。値なしは0mにする（そのままだと約8万mの山になる）。
 */
export function gsiDemToTerrarium(pixels: Uint8ClampedArray): void {
  for (let i = 0; i < pixels.length; i += 4) {
    const x = (pixels[i] ?? 0) * 65536 + (pixels[i + 1] ?? 0) * 256 + (pixels[i + 2] ?? 0);
    let height = 0;
    if (x < 8_388_608) height = x * 0.01;
    else if (x > 8_388_608) height = (x - 16_777_216) * 0.01;
    const v = height + 32768;
    pixels[i] = Math.floor(v / 256);
    pixels[i + 1] = Math.floor(v % 256);
    pixels[i + 2] = Math.floor((v - Math.floor(v)) * 256);
    pixels[i + 3] = 255;
  }
}

/** 舞台の市を見るときの拡大率。中心は、その市の境界の代表点（positionOf）。 */
export const HOME_ZOOM = 9.6;
/** 地図の視点の候補（地方ごと）。 */
export const VIEWPOINTS = {
  kansai: { label: "関西", center: [135.5, 34.75] as Position, zoom: 7.6 },
  kanto: { label: "関東", center: [139.65, 35.75] as Position, zoom: 7.6 },
  hokkaido: { label: "北海道", center: [141.6, 42.9] as Position, zoom: 6.6 },
  tohoku: { label: "宮城・新潟", center: [140.0, 38.1] as Position, zoom: 6.9 },
  chubu: { label: "愛知・静岡", center: [137.6, 35.0] as Position, zoom: 7.4 },
  chugoku: { label: "岡山・広島", center: [133.2, 34.6] as Position, zoom: 7.4 },
  kyushu: { label: "九州", center: [130.75, 32.6] as Position, zoom: 7 },
  okinawa: { label: "沖縄", center: [127.75, 26.3] as Position, zoom: 8.4 },
} as const;
export type ViewpointId = keyof typeof VIEWPOINTS;

export interface MarkerGroup {
  readonly position: Position;
  /** 主人公の住まい → その年の出来事 → 前の年までの出来事 の順 */
  readonly markers: readonly MapMarker[];
}

function markerOrder(marker: MapMarker): number {
  if (marker.kind === "home") return 0;
  return marker.current ? 1 : 2;
}

/** 同じ場所の印を1つにまとめる（同じ市の出来事と住まいが重なって読めなくならないように）。 */
export function groupMarkers(markers: readonly MapMarker[]): MarkerGroup[] {
  const groups = new Map<string, MapMarker[]>();
  for (const marker of markers) {
    const key = marker.position.join(",");
    groups.set(key, [...(groups.get(key) ?? []), marker]);
  }
  return [...groups.values()].map((group) => {
    const sorted = group.toSorted((a, b) => markerOrder(a) - markerOrder(b));
    const first = sorted[0];
    if (first === undefined) throw new Error("空の印のまとまり");
    return { position: first.position, markers: sorted };
  });
}
