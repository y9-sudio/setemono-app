import type { DataKind, IndicatorSeries } from "@toki/schema";
import type { SimulationContext } from "../core/context";
import type { GameState, IndicatorValue } from "../core/state";
import { LIFE_PARAMS } from "./params";

/**
 * 人生モデルが使う国の指標（賃金・物価・失業率など）の、その年の値。
 * データのある年はデータ（手順1で読んだ値）を使う。データの最後の年より後は、標準シナリオ
 * （2026-12-06 承認）として延ばし、種類を scenario にする。データの最初の年より前は値なし（推測しない）。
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

function factPoints(series: IndicatorSeries): { year: number; value: number }[] {
  return series.points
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
 * その年の値。データの最後の年より後は延ばした値（scenario）。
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
  const direct = dataValue(state, series, year);
  if (direct !== undefined) return direct;

  const points = factPoints(series);
  const last = points.at(-1);
  if (last === undefined || year < last.year) return undefined; // 最初の年より前・途中の欠けは埋めない
  const window = LIFE_PARAMS.scenario.trendYears;
  if (method === "level") {
    const recent = points.filter((point) => point.year > last.year - window);
    const average = recent.reduce((sum, point) => sum + point.value, 0) / recent.length;
    return { value: average, kind: "scenario" };
  }
  // 直近 window 年の平均の伸び率（window 年前の値から最後の値までの年率）
  const first = points.find((point) => point.year >= last.year - window);
  if (first === undefined || first.year === last.year) return undefined;
  if (first.value <= 0 || last.value <= 0) return undefined;
  const growth = (last.value / first.value) ** (1 / (last.year - first.year));
  return { value: last.value * growth ** (year - last.year), kind: "scenario" };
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
  universityRate: "jp.university_enrollment_rate",
  unemploymentRate: "jp.unemployment_rate",
} as const;

export interface LivingCostBase {
  /** 大人1人分（等価尺度1）の1年の生活費（円/年） */
  readonly perEquivalentAdult: number;
  readonly kind: DataKind;
}

/**
 * 大人1人分の1年の生活費 ＝ 二人以上の世帯の消費支出（月）÷ √世帯人員 × 12。
 * 家計調査のある2000〜2025年は史実、それより前は2000年の値を消費者物価指数で戻し（extrapolation）、
 * それより後は2025年の値を消費者物価指数（シナリオ）で延ばす（scenario）。
 * √世帯人員で割るのは等価尺度（OECD の平方根尺度）の考え方を使うゲームの決まり。
 */
export function livingCostBase(
  ctx: SimulationContext,
  year: number,
  state?: GameState,
): LivingCostBase | undefined {
  const perAdult = (y: number): number | undefined => {
    const consumption = indicatorAt(ctx, LIFE_INDICATORS.householdConsumption, y, "level", state);
    const size = indicatorAt(ctx, LIFE_INDICATORS.householdSize, y, "level", state);
    if (consumption?.kind !== "fact" || size?.kind !== "fact") return undefined;
    return (consumption.value / Math.sqrt(size.value)) * 12;
  };
  const direct = perAdult(year);
  if (direct !== undefined) return { perEquivalentAdult: direct, kind: "fact" };

  const series = seriesById(ctx, LIFE_INDICATORS.householdConsumption);
  if (series === undefined) return undefined;
  const points = factPoints(series);
  const firstYear = points[0]?.year;
  const lastYear = points.at(-1)?.year;
  if (firstYear === undefined || lastYear === undefined) return undefined;
  const anchorYear = year < firstYear ? firstYear : lastYear;
  const anchor = perAdult(anchorYear);
  const cpiNow = indicatorAt(ctx, LIFE_INDICATORS.cpi, year, "growth", state);
  const cpiAnchor = indicatorAt(ctx, LIFE_INDICATORS.cpi, anchorYear, "growth");
  if (anchor === undefined || cpiNow === undefined || cpiAnchor === undefined) return undefined;
  return {
    perEquivalentAdult: (anchor * cpiNow.value) / cpiAnchor.value,
    kind: year < firstYear ? "extrapolation" : "scenario",
  };
}
