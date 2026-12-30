import {
  isInHomeTown,
  isTownOrVillage,
  municipalityKind,
  officeText,
  influencedIndicator,
  shiftByPercent,
  type IndicatorValue,
  type ProtagonistState,
  type YearRecord,
} from "@toki/engine";
import type { DataKind, IndicatorSeries } from "@toki/schema";
import { TOWN_LAYOUT, type HomeSlot, type TownLayout } from "./townLayout";

/**
 * 統計の値から、模型の街（どの区画に何を置くか）を組み立てる純粋な関数。3D のライブラリには依存しない。
 * 模型の数・種類・階数は統計の値で決まり、置く場所は飾りの決まり（townLayout.ts）。設計は DESIGN.md。
 */

/** 表示の決まり：模型1つが表す数 */
export interface TownScale {
  readonly householdsPerHome: number;
  readonly peoplePerFigure: number;
  readonly salesPerShop: number;
  readonly spendingPerHallFloor: number;
  readonly damagedHousesPerMark: number;
}
export const TOWN_SCALE: TownScale = {
  householdsPerHome: 200,
  peoplePerFigure: 1_000,
  /** 店1つの年間販売額（円、2020年の物価） */
  salesPerShop: 5_000_000_000,
  /** 市役所の1階分の年間の歳出（円、2020年の物価） */
  spendingPerHallFloor: 10_000_000_000,
  damagedHousesPerMark: 200,
};
/**
 * 人口や店の多い市・区は、模型1つが表す数を3〜30倍にする（同じ縮尺だと、模型が区画に入りきらないため。P12・P13・P15・P16）。
 * 町は人口が少なく、模型がほとんど建たないので、5分の1にする（店の多い菊陽町は2分の1）。
 * 数は「模型の読み方」に出るので、市どうしで模型の数をそのまま比べないようにする。
 */
const SCALE_FACTORS: ReadonlyMap<string, number> = new Map(
  (
    [
      [0.5, ["JP-43404"]],
      [30, ["JP-27100", "JP-14100", "JP-23100", "JP-01100"]],
      [
        15,
        [
          "JP-28100",
          "JP-26100",
          "JP-40130",
          "JP-14130",
          "JP-11100",
          "JP-34100",
          "JP-04100",
          "JP-13112",
          "JP-12100",
          "JP-40100",
        ],
      ],
      [10, ["JP-13104"]],
      [
        6,
        [
          "JP-27140",
          "JP-14150",
          "JP-43100",
          "JP-15100",
          "JP-33100",
          "JP-22130",
          "JP-22100",
          "JP-13108",
          "JP-09201",
        ],
      ],
      [
        3,
        [
          "JP-28202",
          "JP-28204",
          "JP-27203",
          "JP-27205",
          "JP-27207",
          "JP-27211",
          "JP-25201",
          "JP-29201",
          "JP-30201",
          "JP-08201",
          "JP-10201",
          "JP-40203",
          "JP-01202",
          "JP-01204",
          "JP-47201",
        ],
      ],
    ] as const
  ).flatMap(([factor, places]) => places.map((place): [string, number] => [place, factor])),
);
function scaleFactor(place: string): number {
  return SCALE_FACTORS.get(place) ?? (isTownOrVillage(place) ? 0.2 : 1);
}
export function townScale(place: string): TownScale {
  const factor = scaleFactor(place);
  return {
    householdsPerHome: TOWN_SCALE.householdsPerHome * factor,
    peoplePerFigure: TOWN_SCALE.peoplePerFigure * factor,
    salesPerShop: TOWN_SCALE.salesPerShop * factor,
    spendingPerHallFloor: TOWN_SCALE.spendingPerHallFloor * factor,
    damagedHousesPerMark: TOWN_SCALE.damagedHousesPerMark * factor,
  };
}
/** これより古い値のままの模型は灰色にする（国勢調査の間隔の5年までは「今の値」とみなす） */
export const STALE_AFTER_YEARS = 5;
const REAL_PRICE_YEAR = 2020;

export const HOME_TYPES = [
  { id: "apartment_11f_plus", label: "マンション（11階建以上）", floors: 12 },
  { id: "apartment_6_10f", label: "マンション（6〜10階建）", floors: 8 },
  { id: "apartment_3_5f", label: "集合住宅（3〜5階建）", floors: 4 },
  { id: "apartment_1_2f", label: "アパート（1・2階建）", floors: 2 },
  { id: "row", label: "長屋建", floors: 1 },
  { id: "detached", label: "一戸建", floors: 1 },
] as const;
export type HomeTypeId = (typeof HOME_TYPES)[number]["id"];

/** 模型の見た目：今の史実の値／古い史実の値のまま／未来（推計・仮定）／改変世界 */
export type Look = "fact" | "stale" | "future" | "counterfactual";

export interface Basis {
  readonly value: number;
  /** 値の年（表示している年より前のことがある） */
  readonly year: number;
  readonly kind: DataKind;
  /** もとの値の種類と年から決めた見た目（主人公の影響で増えた分は別の色にする） */
  readonly look: Look;
  /** 主人公の影響で変わったときの、もとの値（史実・推計）。変わっていなければ null（D8） */
  readonly original: number | null;
}

export interface HomeModel {
  readonly slot: HomeSlot;
  readonly type: HomeTypeId | "unknown";
  readonly floors: number;
  readonly damage: "half_destroyed" | null;
  /** 主人公の影響で増えた住まいか（D8） */
  readonly added: boolean;
}

export type FigureAge = "child" | "working" | "elderly" | "unknown";

export interface TownRow {
  readonly id: string;
  readonly label: string;
  /** 「模型の数」の表示（例："473軒"） */
  readonly models: string;
  /** 元の値の表示。値がなければ null（「データなし」と出す） */
  readonly value: string | null;
  readonly basis: Basis | null;
  /** 主人公の影響（例：「+3.2%（影響がなければ 84,457世帯）」）。なければ null */
  readonly influence: string | null;
  readonly note: string | null;
}

export interface TownModel {
  readonly year: number;
  readonly homes: readonly HomeModel[];
  readonly homesLook: Look;
  readonly vacantLots: readonly HomeSlot[];
  readonly destroyedLots: readonly HomeSlot[];
  readonly figures: readonly FigureAge[];
  readonly peopleLook: Look;
  readonly shops: number;
  /** そのうち、主人公の影響で増えた店の数 */
  readonly addedShops: number;
  readonly shopsLook: Look;
  readonly hallFloors: number;
  readonly hallLook: Look;
  readonly landPrice: IndicatorValue | null;
  readonly protagonistHome: "none" | "here" | "elsewhere";
  readonly protagonistOwns: boolean;
  /** 「模型の読み方」の行 */
  readonly rows: readonly TownRow[];
}

function lookOf(kind: DataKind, valueYear: number, year: number): Look {
  if (kind === "counterfactual") return "counterfactual";
  if (kind !== "fact") return "future";
  return year - valueYear > STALE_AFTER_YEARS ? "stale" : "fact";
}

/** その年までで一番新しい、舞台の市の指標のもとの値（主人公の影響を入れる前）。 */
function latestOriginal(records: readonly YearRecord[], id: string, year: number): Basis | null {
  let found: Basis | null = null;
  for (const record of records) {
    if (record.year > year) continue;
    const value = record.state.region.base[id] ?? record.state.region.indicators[id];
    if (value === undefined || (found !== null && record.year < found.year)) continue;
    found = {
      ...value,
      year: record.year,
      look: lookOf(value.kind, record.year, year),
      original: null,
    };
  }
  return found;
}

/** もとの値に主人公の影響をかけた値にする。変わらなければそのまま。 */
function withInfluence(basis: Basis, shifted: IndicatorValue): Basis {
  return shifted.value === basis.value
    ? basis
    : { ...basis, value: shifted.value, kind: shifted.kind, original: basis.value };
}

/**
 * その年までで一番新しい、舞台の市の指標の値（記録の state.region から読む）。
 * 値が古い年のままでも、主人公の影響は表示している年のものをかける。
 */
export function latestRegionValue(
  records: readonly YearRecord[],
  id: string,
  year: number,
): Basis | null {
  const basis = latestOriginal(records, id, year);
  const offsets = records.find((record) => record.year === year)?.state.region.offsets;
  if (basis === null || offsets === undefined) return basis;
  const name = id.slice(id.indexOf(".") + 1);
  return withInfluence(
    basis,
    influencedIndicator(name, { value: basis.value, kind: basis.kind }, offsets),
  );
}

/** 合計が total になるように、重みに比例した整数に分ける（最大剰余法。同点は並び順）。 */
export function apportion(total: number, weights: readonly number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) return weights.map(() => 0);
  const exact = weights.map((weight) => (total * weight) / sum);
  const counts = exact.map(Math.floor);
  const rest = total - counts.reduce((a, b) => a + b, 0);
  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .toSorted((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const { index } of order.slice(0, rest)) counts[index] = (counts[index] ?? 0) + 1;
  return counts;
}

/**
 * その年の世帯数。実績があればその値。過去の年に実績がなければ、その前の一番新しい実績（国勢調査の年など）を
 * そのまま使う（年も表示する）。実績の後は、人口の推計を、最後の実績の年の
 * 1世帯あたり人数で割る（世帯数の推計はないため。仮定なので scenario）。
 */
export function householdsAt(
  records: readonly YearRecord[],
  prefix: string,
  year: number,
): Basis | null {
  const latest = latestRegionValue(records, `${prefix}.households`, year);
  const households = latestOriginal(records, `${prefix}.households`, year);
  const population = latestOriginal(records, `${prefix}.population`, year);
  if (
    households === null ||
    population === null ||
    population.year <= households.year ||
    population.kind === "fact"
  ) {
    return latest;
  }
  const base = latestOriginal(records, `${prefix}.population`, households.year);
  if (base?.year !== households.year) return latest;
  const kind = population.kind === "counterfactual" ? "counterfactual" : "scenario";
  const estimate: Basis = {
    value: Math.round((population.value * households.value) / base.value),
    year: population.year,
    kind,
    look: lookOf(kind, population.year, year),
    original: null,
  };
  const offset = records.find((record) => record.year === year)?.state.region.offsets.population;
  return withInfluence(estimate, shiftByPercent(estimate, offset ?? 0));
}

/** 主人公の影響がないときの値（変わっていなければ今の値）。 */
function originalOf(basis: Basis | null): number | undefined {
  return basis?.original ?? basis?.value;
}

/** 主人公の影響の表示（例：「+3.2%（影響がなければ 84,457世帯）」）。 */
function influenceText(basis: Basis | null, format: (value: number) => string): string | null {
  if (basis?.original === null || basis === null || basis.original <= 0) return null;
  const percent = (100 * basis.value) / basis.original - 100;
  return `${percent >= 0 ? "+" : "−"}${Math.abs(percent).toFixed(1)}%（影響がなければ ${format(basis.original)}）`;
}

/** 名目の金額を2020年の物価に直す（消費者物価指数の史実の値で割る。未来は、計算した物価の値）。 */
function toRealPrice(
  basis: Basis | null,
  cpi: IndicatorSeries | undefined,
  records: readonly YearRecord[],
): Basis | null {
  if (basis === null) return null;
  const at = (year: number) =>
    cpi?.points.find((point) => point.year === year)?.value ??
    records.find((record) => record.year === year)?.state.countries.JP.indicators["jp.cpi"]?.value;
  const base = at(REAL_PRICE_YEAR);
  const own = at(basis.year);
  if (base === undefined || own === undefined) return null;
  return scaled(basis, base / own);
}

const number = (value: number) => Math.round(value).toLocaleString("ja-JP");
const oku = (yen: number) =>
  `${number(yen / 100_000_000)}億円（${String(REAL_PRICE_YEAR)}年の物価）`;

export interface TownInput {
  readonly records: readonly YearRecord[];
  readonly year: number;
  readonly homePlace: string;
  /** 消費者物価指数（jp.cpi の史実の時系列） */
  readonly cpi: IndicatorSeries | undefined;
  readonly landPrice: IndicatorValue | null;
  /** 主人公の影響がないときの地価。省略時は landPrice と同じ */
  readonly originalLandPrice?: IndicatorValue | null;
  readonly protagonist: ProtagonistState;
}

export function buildTown(input: TownInput, layout: TownLayout = TOWN_LAYOUT): TownModel {
  const { records, year, homePlace, cpi, landPrice, protagonist } = input;
  const prefix = homePlace.toLowerCase();
  const latest = (name: string) => latestRegionValue(records, `${prefix}.${name}`, year);
  const rows: TownRow[] = [];
  const scale = townScale(homePlace);
  const homeCount = (value: number | undefined) =>
    Math.round((value ?? 0) / scale.householdsPerHome);
  /** その指標の値がある最初の年（どの年にもなければ null）。 */
  const firstYear = (name: string) =>
    records.find(({ state: { region } }) => region.indicators[`${prefix}.${name}`] !== undefined)
      ?.year ?? null;
  const dataFrom = (label: string, name: string, unit = "年") => {
    const first = firstYear(name);
    return first === null
      ? `${label}のデータがない`
      : `${label}のデータは${String(first)}${unit}から`;
  };

  // 住まい
  const households = householdsAt(records, prefix, year);
  const count = Math.min(homeCount(households?.value), layout.homes.length);
  const originalCount = Math.min(homeCount(originalOf(households)), layout.homes.length);
  const peak = records
    .filter((record) => record.year <= year)
    .reduce(
      (max, r) => Math.max(max, homeCount(householdsAt(records, prefix, r.year)?.value)),
      Math.max(count, originalCount),
    );
  const damageAt = (name: string) => {
    const basis = latest(`earthquake_houses_${name}`);
    return basis?.year === year ? basis : null;
  };
  const destroyed = damageAt("destroyed");
  const half = damageAt("half_destroyed");
  const marks = (basis: Basis | null) =>
    basis === null ? 0 : Math.round(basis.value / scale.damagedHousesPerMark);

  // 全壊の区画は住まいの並びの中に置き、その分だけ外側の区画まで使う（世帯数は減らさない）
  const used = layout.homes.slice(0, count + marks(destroyed));
  const destroyedLots = used
    .toSorted((a, b) => a.variation - b.variation)
    .slice(0, marks(destroyed));
  const destroyedSet = new Set(destroyedLots);
  const occupied = used.filter((slot) => !destroyedSet.has(slot));
  const halfSet = new Set(
    occupied.toSorted((a, b) => a.variation - b.variation).slice(0, marks(half)),
  );
  const mix = HOME_TYPES.map((type) => latest(`main_households_${type.id}`));
  const known = mix.flatMap((basis) => (basis === null ? [] : [basis]));
  const hasMix = known.length === HOME_TYPES.length;
  const typeCounts = hasMix
    ? apportion(
        occupied.length,
        known.map((basis) => basis.value),
      )
    : [];
  // 主人公の影響で増えた分は、外側の区画に置く
  const addedSet = new Set(occupied.slice(Math.min(occupied.length, originalCount)));
  const typeQueue = HOME_TYPES.flatMap((type, index) =>
    Array.from({ length: typeCounts[index] ?? 0 }, () => type),
  );
  const homes = occupied
    .toSorted((a, b) => a.heightRank - b.heightRank)
    .map((slot, index): HomeModel => {
      const type = typeQueue[index];
      return {
        slot,
        type: type?.id ?? "unknown",
        floors: type?.floors ?? 1,
        damage: halfSet.has(slot) ? "half_destroyed" : null,
        added: addedSet.has(slot),
      };
    });
  const vacantLots = layout.homes.slice(used.length, Math.max(used.length, peak));

  rows.push({
    id: "homes",
    label: "住まい",
    models: `${number(count)}軒（1軒＝${number(scale.householdsPerHome)}世帯）`,
    value: households === null ? null : `${number(households.value)}世帯`,
    basis: households,
    influence: influenceText(households, (value) => `${number(value)}世帯`),
    note:
      households?.kind === "scenario"
        ? "世帯数の推計はないので、人口の推計を最後の実績の1世帯あたり人数で割った値（仮定）"
        : households === null
          ? `${dataFrom("世帯数", "households")}（家がなかったのではない）`
          : null,
  });
  const mixBasis = hasMix ? (known[0] ?? null) : null;
  rows.push({
    id: "home-types",
    label: "住まいの種類",
    models: hasMix
      ? HOME_TYPES.map((type, i) => `${type.label} ${String(typeCounts[i] ?? 0)}`).join("、")
      : "種類のわからない灰色の屋根の家",
    value: hasMix ? "国勢調査の建て方別の主世帯数の割合" : null,
    // 割合は主人公の影響で変わらない（どの建て方も同じ割合で動く）ので、もとの種類で示す
    basis: hasMix ? latestOriginal(records, `${prefix}.main_households_detached`, year) : null,
    influence: null,
    note: hasMix
      ? year > (mixBasis?.year ?? year) + STALE_AFTER_YEARS
        ? "種類の割合は最後の国勢調査のまま変わらないと仮定"
        : null
      : dataFrom("建て方別", "main_households_detached"),
  });
  if (vacantLots.length > 0) {
    rows.push({
      id: "vacant",
      label: "空き区画",
      models: `${number(vacantLots.length)}区画`,
      value: "世帯が一番多かったときより減った分（空き家の統計ではない）",
      basis: null,
      influence: null,
      note: null,
    });
  }
  if (destroyed !== null && half !== null) {
    rows.push({
      id: "damage",
      label: "震災の被害",
      models: `ブルーシートの区画 ${String(destroyedLots.length)}、屋根のブルーシート ${String(halfSet.size)}（1つ＝${number(scale.damagedHousesPerMark)}棟）`,
      value: `全壊 ${number(destroyed.value)}棟、半壊 ${number(half.value)}棟`,
      basis: destroyed,
      influence: null,
      note: "被害のあった場所は表していない。棟の数で、世帯の数とは違う",
    });
  }

  // 人
  const population = latest("population");
  const figureCount =
    population === null
      ? 0
      : Math.min(Math.round(population.value / scale.peoplePerFigure), layout.people.length);
  const ages = [
    latest("child_population_share"),
    latest("working_age_share"),
    latest("aging_rate"),
  ];
  const [child, working, elderly] = ages;
  const agesKnown =
    child !== null &&
    child !== undefined &&
    working !== null &&
    working !== undefined &&
    elderly !== null &&
    elderly !== undefined;
  const ageCounts = agesKnown
    ? apportion(figureCount, [child.value, working.value, elderly.value])
    : [0, 0, 0];
  const figures = mixFigures(ageCounts, figureCount);
  rows.push({
    id: "people",
    label: "人",
    models: `${number(figureCount)}人（1人＝${number(scale.peoplePerFigure)}人）`,
    value: population === null ? null : `${number(population.value)}人`,
    basis: population,
    influence: influenceText(population, (value) => `${number(value)}人`),
    note: population === null ? dataFrom("人口", "population") : null,
  });
  rows.push({
    id: "ages",
    label: "人の年齢（服の色）",
    models: agesKnown
      ? `子ども ${String(ageCounts[0] ?? 0)}、15〜64歳 ${String(ageCounts[1] ?? 0)}、65歳以上 ${String(ageCounts[2] ?? 0)}`
      : "年齢のわからない灰色の人",
    value: agesKnown
      ? `15歳未満 ${child.value.toFixed(1)}%、15〜64歳 ${working.value.toFixed(1)}%、65歳以上 ${elderly.value.toFixed(1)}%`
      : null,
    basis: elderly ?? null,
    influence:
      agesKnown && (child.original !== null || elderly.original !== null)
        ? `影響がなければ 15歳未満 ${(originalOf(child) ?? 0).toFixed(1)}%、65歳以上 ${(originalOf(elderly) ?? 0).toFixed(1)}%`
        : null,
    note: agesKnown ? null : dataFrom("年齢別", "aging_rate"),
  });

  // 店（元の単位は百万円）と市役所（千円）
  // 2012年からは調査の方法が違う別の指標（P14）。値があるときは新しいほうを使う
  const newSales = latest("retail_sales_since_2012");
  const sales = toRealPrice(scaled(newSales ?? latest("retail_sales"), 1_000_000), cpi, records);
  // 改変世界の未来も、史実の物価のない年なら未来の仮定
  const salesInFuture =
    sales !== null && cpi?.points.every(({ year: known }) => known < sales.year) === true;
  const shopCount = (yen: number | undefined) =>
    Math.min(Math.round((yen ?? 0) / scale.salesPerShop), layout.shops.length);
  const shops = shopCount(sales?.value);
  const addedShops = Math.max(0, shops - shopCount(originalOf(sales)));
  rows.push({
    id: "shops",
    label: "商店街の店",
    models: `${String(shops)}軒（1軒＝年間${number(scale.salesPerShop / 100_000_000)}億円の販売額）`,
    value: sales === null ? null : oku(sales.value),
    basis: sales,
    influence: influenceText(sales, oku),
    note:
      sales === null
        ? `${dataFrom("小売業", "retail_sales")}（店がなかったのではない）`
        : sales.look === "stale"
          ? "最後のデータのまま（灰色）。今の販売額ではない"
          : salesInFuture
            ? "未来は、住民1人あたりの販売額（物価の分を除く）が変わらないとした仮定"
            : newSales === null
              ? null
              : "2012年からは調査の方法が違うので、2007年までの店の数とそのまま比べられない",
  });
  // 宝塚市は市の統計書の一般会計、ほかの市町は総務省の普通会計（範囲が少し違う。P12）
  const account =
    firstYear("general_account_expenditure") === null
      ? { name: "ordinary_account_expenditure", label: "普通会計" }
      : { name: "general_account_expenditure", label: "一般会計" };
  const spending = toRealPrice(scaled(latest(account.name), 1_000), cpi, records);
  const hallFloors =
    spending === null ? 0 : Math.max(1, Math.round(spending.value / scale.spendingPerHallFloor));
  rows.push({
    id: "hall",
    label: officeText("市役所", homePlace),
    models:
      hallFloors === 0
        ? "空き地"
        : `${String(hallFloors)}階（1階＝年間${number(scale.spendingPerHallFloor / 100_000_000)}億円の歳出）`,
    value: spending === null ? null : `${account.label}の歳出 ${oku(spending.value)}`,
    basis: spending,
    influence: null,
    note:
      spending === null
        ? dataFrom(`${municipalityKind(homePlace)}の財政`, account.name, "年度")
        : null,
  });
  const originalLand = input.originalLandPrice ?? landPrice;
  const landBasis: Basis | null =
    landPrice === null || originalLand === null
      ? null
      : {
          ...landPrice,
          year,
          look: lookOf(originalLand.kind, year, year),
          original: originalLand.value === landPrice.value ? null : originalLand.value,
        };
  rows.push({
    id: "land-price",
    label: "歩道の色（地価）",
    models: "地図と同じ色分け",
    value: landPrice === null ? null : `住宅地の平均 ${number(landPrice.value)}円/m²`,
    basis: landBasis,
    influence: influenceText(landBasis, (value) => `${number(value)}円/m²`),
    note:
      landPrice === null ? "地図と同じ地価のデータがない（1983年から。それより前は灰色）" : null,
  });

  const place = protagonist.home?.purchase.place ?? homePlace;
  return {
    year,
    homes,
    homesLook: households?.look ?? "stale",
    vacantLots,
    destroyedLots,
    figures,
    peopleLook: population?.look ?? "stale",
    shops,
    addedShops,
    shopsLook: sales?.look ?? "stale",
    hallFloors,
    hallLook: spending?.look ?? "stale",
    landPrice,
    protagonistHome:
      protagonist.stage === "unborn" || protagonist.stage === "deceased"
        ? "none"
        : isInHomeTown(place, homePlace)
          ? "here"
          : "elsewhere",
    protagonistOwns: protagonist.home !== null,
    rows,
  };
}

function scaled(basis: Basis | null, factor: number): Basis | null {
  return basis === null
    ? null
    : {
        ...basis,
        value: basis.value * factor,
        original: basis.original === null ? null : basis.original * factor,
      };
}

/** 年齢ごとの人数を、街の中で偏らないように混ぜて並べる（いつも同じ並び）。 */
function mixFigures(counts: readonly number[], total: number): FigureAge[] {
  const ids: FigureAge[] = ["child", "working", "elderly"];
  const known = counts.reduce((a, b) => a + b, 0);
  if (known === 0) return Array.from({ length: total }, () => "unknown");
  return ids
    .flatMap((age, k) => {
      const n = counts[k] ?? 0;
      return Array.from({ length: n }, (_, i) => ({ age, position: (i + 0.5) / n, k }));
    })
    .toSorted((a, b) => a.position - b.position || a.k - b.k)
    .map(({ age }) => age);
}
