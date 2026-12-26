import type { IndicatorValues, ProtagonistState, YearRecord } from "@toki/engine";
import type { DataKind, IndicatorSeries } from "@toki/schema";
import { TOWN_LAYOUT, type HomeSlot, type TownLayout } from "./townLayout";

/**
 * 統計の値から、模型の街（どの区画に何を置くか）を組み立てる純粋な関数。3D のライブラリには依存しない。
 * 模型の数・種類・階数は統計の値で決まり、置く場所は飾りの決まり（townLayout.ts）。設計は DESIGN.md。
 */

type IndicatorValue = IndicatorValues[string];

/** 表示の決まり：模型1つが表す数 */
export const TOWN_SCALE = {
  householdsPerHome: 200,
  peoplePerFigure: 1_000,
  /** 店1つの年間販売額（円、2020年の物価） */
  salesPerShop: 5_000_000_000,
  /** 市役所の1階分の年間の歳出（円、2020年の物価） */
  spendingPerHallFloor: 10_000_000_000,
  damagedHousesPerMark: 200,
} as const;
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
  readonly look: Look;
}

export interface HomeModel {
  readonly slot: HomeSlot;
  readonly type: HomeTypeId | "unknown";
  readonly floors: number;
  readonly damage: "half_destroyed" | null;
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

/** その年までで一番新しい、舞台の市の指標の値（記録の state.region から読む）。 */
export function latestRegionValue(
  records: readonly YearRecord[],
  id: string,
  year: number,
): Basis | null {
  let found: Basis | null = null;
  for (const record of records) {
    if (record.year > year) continue;
    const value = record.state.region.indicators[id];
    if (value === undefined || (found !== null && record.year < found.year)) continue;
    found = { ...value, year: record.year, look: lookOf(value.kind, record.year, year) };
  }
  return found;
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
 * その年の世帯数。実績（毎年）があればその値。実績の後は、人口の推計を、最後の実績の年の
 * 1世帯あたり人数で割る（世帯数の推計はないため。仮定なので scenario）。
 */
export function householdsAt(
  records: readonly YearRecord[],
  prefix: string,
  year: number,
): Basis | null {
  const households = latestRegionValue(records, `${prefix}.households`, year);
  const population = latestRegionValue(records, `${prefix}.population`, year);
  if (households === null || population === null || population.year <= households.year) {
    return households;
  }
  const base = latestRegionValue(records, `${prefix}.population`, households.year);
  if (base?.year !== households.year) return households;
  const kind = population.kind === "counterfactual" ? "counterfactual" : "scenario";
  return {
    value: Math.round((population.value * households.value) / base.value),
    year: population.year,
    kind,
    look: lookOf(kind, population.year, year),
  };
}

function homeCount(basis: Basis | null): number {
  return basis === null ? 0 : Math.round(basis.value / TOWN_SCALE.householdsPerHome);
}

/** 名目の金額を2020年の物価に直す（消費者物価指数の史実の値で割る）。 */
function toRealPrice(basis: Basis | null, cpi: IndicatorSeries | undefined): Basis | null {
  if (basis === null) return null;
  const at = (year: number) => cpi?.points.find((point) => point.year === year)?.value;
  const base = at(REAL_PRICE_YEAR);
  const own = at(basis.year);
  if (base === undefined || own === undefined) return null;
  return { ...basis, value: (basis.value * base) / own };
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
  readonly protagonist: ProtagonistState;
}

export function buildTown(input: TownInput, layout: TownLayout = TOWN_LAYOUT): TownModel {
  const { records, year, homePlace, cpi, landPrice, protagonist } = input;
  const prefix = homePlace.toLowerCase();
  const latest = (name: string) => latestRegionValue(records, `${prefix}.${name}`, year);
  const rows: TownRow[] = [];

  // 住まい
  const households = householdsAt(records, prefix, year);
  const count = Math.min(homeCount(households), layout.homes.length);
  const peak = records
    .filter((record) => record.year <= year)
    .reduce((max, r) => Math.max(max, homeCount(householdsAt(records, prefix, r.year))), count);
  const damageAt = (name: string) => {
    const basis = latest(`earthquake_houses_${name}`);
    return basis?.year === year ? basis : null;
  };
  const destroyed = damageAt("destroyed");
  const half = damageAt("half_destroyed");
  const marks = (basis: Basis | null) =>
    basis === null ? 0 : Math.round(basis.value / TOWN_SCALE.damagedHousesPerMark);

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
      };
    });
  const vacantLots = layout.homes.slice(used.length, Math.max(used.length, peak));

  rows.push({
    id: "homes",
    label: "住まい",
    models: `${number(count)}軒（1軒＝${number(TOWN_SCALE.householdsPerHome)}世帯）`,
    value: households === null ? null : `${number(households.value)}世帯`,
    basis: households,
    note:
      households?.kind === "scenario"
        ? "世帯数の推計はないので、人口の推計を最後の実績の1世帯あたり人数で割った値（仮定）"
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
    basis: mixBasis,
    note: hasMix
      ? year > (mixBasis?.year ?? year) + STALE_AFTER_YEARS
        ? "種類の割合は最後の国勢調査のまま変わらないと仮定"
        : null
      : "建て方別のデータは2000年から",
  });
  if (vacantLots.length > 0) {
    rows.push({
      id: "vacant",
      label: "空き区画",
      models: `${number(vacantLots.length)}区画`,
      value: "世帯が一番多かった年より減った分（空き家の統計ではない）",
      basis: null,
      note: null,
    });
  }
  if (destroyed !== null && half !== null) {
    rows.push({
      id: "damage",
      label: "震災の被害",
      models: `ブルーシートの区画 ${String(destroyedLots.length)}、屋根のブルーシート ${String(halfSet.size)}（1つ＝${number(TOWN_SCALE.damagedHousesPerMark)}棟）`,
      value: `全壊 ${number(destroyed.value)}棟、半壊 ${number(half.value)}棟`,
      basis: destroyed,
      note: "被害のあった場所は表していない。棟の数で、世帯の数とは違う",
    });
  }

  // 人
  const population = latest("population");
  const figureCount =
    population === null
      ? 0
      : Math.min(Math.round(population.value / TOWN_SCALE.peoplePerFigure), layout.people.length);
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
    models: `${number(figureCount)}人（1人＝${number(TOWN_SCALE.peoplePerFigure)}人）`,
    value: population === null ? null : `${number(population.value)}人`,
    basis: population,
    note: null,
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
    note: agesKnown ? null : "年齢別のデータは1980年から",
  });

  // 店（元の単位は百万円）と市役所（千円）
  const sales = toRealPrice(scaled(latest("retail_sales"), 1_000_000), cpi);
  const shops =
    sales === null
      ? 0
      : Math.min(Math.round(sales.value / TOWN_SCALE.salesPerShop), layout.shops.length);
  rows.push({
    id: "shops",
    label: "商店街の店",
    models: `${String(shops)}軒（1軒＝年間${number(TOWN_SCALE.salesPerShop / 100_000_000)}億円の販売額）`,
    value: sales === null ? null : oku(sales.value),
    basis: sales,
    note:
      sales === null
        ? "小売業のデータは1974年から（店がなかったのではない）"
        : sales.look === "stale"
          ? "最後のデータのまま（灰色）。今の販売額ではない"
          : null,
  });
  const spending = toRealPrice(scaled(latest("general_account_expenditure"), 1_000), cpi);
  const hallFloors =
    spending === null
      ? 0
      : Math.max(1, Math.round(spending.value / TOWN_SCALE.spendingPerHallFloor));
  rows.push({
    id: "hall",
    label: "市役所",
    models:
      hallFloors === 0
        ? "空き地"
        : `${String(hallFloors)}階（1階＝年間${number(TOWN_SCALE.spendingPerHallFloor / 100_000_000)}億円の歳出）`,
    value: spending === null ? null : `一般会計の歳出 ${oku(spending.value)}`,
    basis: spending,
    note: spending === null ? "市の財政のデータは1979年度から" : null,
  });
  rows.push({
    id: "land-price",
    label: "歩道の色（地価）",
    models: "地図と同じ色分け",
    value: landPrice === null ? null : `住宅地の平均 ${number(landPrice.value)}円/m²`,
    basis:
      landPrice === null ? null : { ...landPrice, year, look: lookOf(landPrice.kind, year, year) },
    note: landPrice === null ? "地価のデータは1983年から（それより前は灰色）" : null,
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
    shopsLook: sales?.look ?? "stale",
    hallFloors,
    hallLook: spending?.look ?? "stale",
    landPrice,
    protagonistHome:
      protagonist.stage === "unborn" ? "none" : place === homePlace ? "here" : "elsewhere",
    protagonistOwns: protagonist.home !== null,
    rows,
  };
}

function scaled(basis: Basis | null, factor: number): Basis | null {
  return basis === null ? null : { ...basis, value: basis.value * factor };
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
