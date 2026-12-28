import type { DataKind, IndicatorSeries, PlaceSeriesTable, SeriesPoint } from "@toki/schema";
import type { SimulationContext } from "../core/context";
import type { GameState, IndicatorValue } from "../core/state";
import { worldTrackOf } from "../scenario/track";
import { LIFE_PARAMS } from "./params";

/**
 * 人生モデルが使う国の指標（賃金・物価・失業率など）の、その年の値。
 * データのある年はデータ（手順1で読んだ値）を使う。データの最後の年より後は、標準シナリオ
 * （2026-12-06 承認）として延ばし、種類を scenario にする。データの最初の年より前は値なし（推測しない）。
 * ただし賃金と物価は、範囲の違う古い統計があるので、それを最初の年の値が合うようにつなぐ（種類は extrapolation。P11）。
 */

/** 延ばし方。growth：直近 n 年の平均の伸び率が続く / level：直近 n 年の平均の水準が続く */
export type ExtendMethod = "growth" | "level";

const seriesCache = new WeakMap<object, ReadonlyMap<string, IndicatorSeries>>();

function seriesById(ctx: SimulationContext, id: string): IndicatorSeries | undefined {
  const indicators = ctx.data.indicators ?? [];
  let index = seriesCache.get(indicators);
  if (index === undefined) {
    index = new Map(indicators.map((series) => [series.id, series]));
    seriesCache.set(indicators, index);
  }
  return index.get(id);
}

interface YearValue {
  readonly year: number;
  readonly value: number;
}

function factPoints(points: readonly SeriesPoint[]): YearValue[] {
  return points
    .filter((point) => point.kind === "fact")
    .map(({ year, value }) => ({ year, value }))
    .toSorted((a, b) => a.year - b.year);
}

/** データの値。手順1・3で状態に入れた値があればそれを使う（改変世界モードの計算値にも合わせるため）。 */
function dataValue(
  state: GameState | undefined,
  series: IndicatorSeries,
  year: number,
): IndicatorValue | undefined {
  if (state !== undefined && state.year === year) {
    const fromState = state.countries.JP.indicators[series.id];
    if (fromState !== undefined) return fromState;
  }
  const point = series.points.find((candidate) => candidate.year === year);
  return point === undefined ? undefined : { value: point.value, kind: point.kind };
}

/**
 * データの最後の年より後の値（標準シナリオ。種類は scenario）。最初の年より前・途中の欠けは埋めない。
 * level：直近 trendYears 年の平均の水準が続く / growth：直近 trendYears 年の平均の伸び率が続く。
 */
export function extendPoints(
  points: readonly SeriesPoint[],
  year: number,
  method: ExtendMethod,
): IndicatorValue | undefined {
  const facts = factPoints(points);
  const last = facts.at(-1);
  if (last === undefined || year < last.year) return undefined;
  const window = LIFE_PARAMS.scenario.trendYears;
  if (method === "level") {
    const recent = facts.filter((point) => point.year > last.year - window);
    const average = recent.reduce((sum, point) => sum + point.value, 0) / recent.length;
    return { value: average, kind: "scenario" };
  }
  // 直近 window 年の平均の伸び率（window 年前の値から最後の値までの年率）
  const first = facts.find((point) => point.year >= last.year - window);
  if (first === undefined || first.year === last.year) return undefined;
  if (first.value <= 0 || last.value <= 0) return undefined;
  const growth = (last.value / first.value) ** (1 / (last.year - first.year));
  return { value: last.value * growth ** (year - last.year), kind: "scenario" };
}

/** 指標のデータの、最初の史実の年。データがなければ undefined。 */
export function firstFactYear(ctx: SimulationContext, id: string): number | undefined {
  const series = seriesById(ctx, id);
  return series === undefined ? undefined : factPoints(series.points)[0]?.year;
}

/** 最初の年より前をつなぐ、範囲の違う古い統計（P11）。 */
const BACK_LINKS: Readonly<Record<string, string>> = {
  "jp.nominal_wage_index": "jp.monthly_cash_earnings_before_1970",
  "jp.cpi": "jp.cpi_before_1960",
};

/** 古い統計の動きで、最初の年より前へ戻した値（最初の年の値 × 古い統計の比。種類は extrapolation）。 */
function backLinkedValue(
  ctx: SimulationContext,
  series: IndicatorSeries,
  year: number,
): IndicatorValue | undefined {
  const linkId = BACK_LINKS[series.id];
  const link = linkId === undefined ? undefined : seriesById(ctx, linkId);
  const first = factPoints(series.points)[0];
  if (link === undefined || first === undefined || year >= first.year) return undefined;
  const at = (y: number): number | undefined => link.points.find((p) => p.year === y)?.value;
  const then = at(year);
  const joint = at(first.year);
  if (then === undefined || joint === undefined || joint <= 0) return undefined;
  return { value: (first.value * then) / joint, kind: "extrapolation" };
}

/**
 * その年の値。データの最後の年より後は延ばした値（scenario）。賃金と物価は、最初の年より前もつないだ値を返す。
 * state は「その年の手順1を終えた状態」を渡す（省略時はデータだけを見る）。
 */
export function indicatorAt(
  ctx: SimulationContext,
  id: string,
  year: number,
  method: ExtendMethod,
  state?: GameState,
): IndicatorValue | undefined {
  const series = seriesById(ctx, id);
  if (series === undefined) return undefined;
  return (
    dataValue(state, series, year) ??
    backLinkedValue(ctx, series, year) ??
    extendPoints(series.points, year, method)
  );
}

const placeTableCache = new WeakMap<object, ReadonlyMap<string, PlaceSeriesTable>>();

/** 場所ごとの時系列の表（ID で引く）。 */
export function placeTableById(ctx: SimulationContext, id: string): PlaceSeriesTable | undefined {
  const tables = ctx.data.placeTables ?? [];
  let index = placeTableCache.get(tables);
  if (index === undefined) {
    index = new Map(tables.map((table) => [table.id, table]));
    placeTableCache.set(tables, index);
  }
  return index.get(id);
}

/** その年の消費者物価指数。未来はシナリオ（改変世界モードでは改変した計算）の値。 */
function cpiInYear(ctx: SimulationContext, year: number): IndicatorValue | undefined {
  const { cpi } = LIFE_INDICATORS;
  return worldTrackOf(ctx).layers.get(year)?.JP[cpi] ?? indicatorAt(ctx, cpi, year, "growth");
}

/**
 * 場所ごとの値段（地価・建築単価）の、データの最後の年より後の値（種類は scenario。2026-12-27 承認）。
 * 直近 trendYears 年の平均の伸びを priceTrendFadeYears 年かけて弱め、その分を物価上昇率に置きかえる。
 * その後は物価と同じ率で動く。直近の急な値上がりや値下がりが、何十年も続くことはないと考えるため（ルール5）。
 */
function extendPrice(
  ctx: SimulationContext,
  points: readonly SeriesPoint[],
  year: number,
): IndicatorValue | undefined {
  const facts = factPoints(points);
  const last = facts.at(-1);
  if (last === undefined || year <= last.year) return undefined;
  const { trendYears, priceTrendFadeYears } = LIFE_PARAMS.scenario;
  const first = facts.find((point) => point.year >= last.year - trendYears);
  if (first === undefined || first.year === last.year) return undefined;
  if (first.value <= 0 || last.value <= 0) return undefined;
  const trend = Math.log(last.value / first.value) / (last.year - first.year);
  let growth = 0;
  let kind: DataKind = "scenario";
  let before = cpiInYear(ctx, last.year);
  for (let y = last.year + 1; y <= year; y += 1) {
    const now = cpiInYear(ctx, y);
    if (before === undefined || now === undefined) return undefined;
    const weight = Math.max(0, 1 - (y - last.year) / priceTrendFadeYears);
    growth += weight * trend + (1 - weight) * Math.log(now.value / before.value);
    if (now.kind === "counterfactual") kind = "counterfactual";
    before = now;
  }
  return { value: last.value * Math.exp(growth), kind };
}

/**
 * 場所ごとの時系列の表の、ある場所・ある年の値。データの最後の年より後は extendPrice の決まりで延ばす。
 * 表や場所がない、データの最初の年より前、途中の欠けの年は undefined（推測しない）。
 */
export function placeSeriesAt(
  ctx: SimulationContext,
  tableId: string,
  place: string,
  year: number,
): IndicatorValue | undefined {
  const entry = placeTableById(ctx, tableId)?.places[place];
  if (entry === undefined) return undefined;
  const point = entry.points.find((candidate) => candidate.year === year);
  if (point !== undefined) return { value: point.value, kind: point.kind };
  return extendPrice(ctx, entry.points, year);
}

/** 指標の画面用の名前（データにある title）。 */
export function indicatorTitle(ctx: SimulationContext, id: string): string | undefined {
  return seriesById(ctx, id)?.title;
}

export const LIFE_INDICATORS = {
  wageIndex: "jp.nominal_wage_index",
  cpi: "jp.cpi",
  householdConsumption: "jp.household_consumption",
  householdSize: "jp.household_size",
  highSchoolRate: "jp.high_school_enrollment_rate",
  universityRate: "jp.university_enrollment_rate",
  unemploymentRate: "jp.unemployment_rate",
} as const;

/**
 * 家計調査の消費支出と世帯人員の組（新しい順）。調査の範囲が違うので別の系列だが、どれも実績なので、
 * その年に値のある組をそのまま使う（P11）：2000年〜（農林漁家世帯を含む）、1963〜1999年（除く）、1947〜1962年（全都市）。
 */
export const HOUSEHOLD_SERIES: readonly (readonly [consumption: string, size: string])[] = [
  [LIFE_INDICATORS.householdConsumption, LIFE_INDICATORS.householdSize],
  ["jp.household_consumption_nonfarm_before_2000", "jp.household_size_nonfarm_before_2000"],
  ["jp.household_consumption_cities_before_1963", "jp.household_size_cities_before_1963"],
];

export interface LivingCostBase {
  /** 大人1人分（等価尺度1）の1年の生活費（円/年） */
  readonly perEquivalentAdult: number;
  readonly kind: DataKind;
  /** もとにした指標（消費支出・世帯人員） */
  readonly basis: readonly string[];
}

/**
 * 大人1人分の1年の生活費 ＝ 二人以上の世帯の消費支出（月）÷ √世帯人員 × 12。
 * 家計調査のある1947〜2025年は史実、それより後は2025年の値を消費者物価指数（シナリオ）で延ばす（scenario）。
 * 1946年までは値なし。古い調査がデータにないときは、最初の年の値を消費者物価指数で戻す（extrapolation）。
 * √世帯人員で割るのは等価尺度（OECD の平方根尺度）の考え方を使うゲームの決まり。
 */
export function livingCostBase(
  ctx: SimulationContext,
  year: number,
  state?: GameState,
): LivingCostBase | undefined {
  const perAdult = (y: number): LivingCostBase | undefined => {
    for (const basis of HOUSEHOLD_SERIES) {
      const consumption = indicatorAt(ctx, basis[0], y, "level", state);
      const size = indicatorAt(ctx, basis[1], y, "level", state);
      if (consumption?.kind !== "fact" || size?.kind !== "fact") continue;
      const perEquivalentAdult = (consumption.value / Math.sqrt(size.value)) * 12;
      return { perEquivalentAdult, kind: "fact", basis };
    }
    return undefined;
  };
  const direct = perAdult(year);
  if (direct !== undefined) return direct;

  const series = seriesById(ctx, LIFE_INDICATORS.householdConsumption);
  if (series === undefined) return undefined;
  const lastYear = factPoints(series.points).at(-1)?.year;
  const firstYear = HOUSEHOLD_SERIES.map(([id]) => firstFactYear(ctx, id)).reduce(
    (min, y) => (y === undefined || (min !== undefined && min <= y) ? min : y),
    undefined,
  );
  if (firstYear === undefined || lastYear === undefined) return undefined;
  const anchorYear = year < firstYear ? firstYear : lastYear;
  const anchor = perAdult(anchorYear);
  const cpiNow = indicatorAt(ctx, LIFE_INDICATORS.cpi, year, "growth", state);
  const cpiAnchor = indicatorAt(ctx, LIFE_INDICATORS.cpi, anchorYear, "growth");
  if (anchor === undefined || cpiNow === undefined || cpiAnchor === undefined) return undefined;
  return {
    perEquivalentAdult: (anchor.perEquivalentAdult * cpiNow.value) / cpiAnchor.value,
    kind: year < firstYear ? "extrapolation" : "scenario",
    basis: [...anchor.basis, LIFE_INDICATORS.cpi],
  };
}
