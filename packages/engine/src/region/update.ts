import type { IndicatorSeries } from "@toki/schema";
import type { SimulationContext } from "../core/context";
import type { GameState, IndicatorValue } from "../core/state";
import { worldTrackOf } from "../scenario/track";
import { applyInfluence, deviationOf, influenceLimitsOf, stepInfluence } from "./influence";

/**
 * 地域・市町村の指標のうち、舞台（state.region.place）にあてはまるものか。
 * 舞台そのもの（"JP-28214"）と、それを含む上の地域（"JP-28"＝兵庫県）の指標を使う。
 * 国（"JP"）と世界は手順1で扱うので、ここでは使わない。
 */
export function appliesToRegion(seriesPlace: string, regionPlace: string): boolean {
  if (!seriesPlace.includes("-")) return false;
  return (
    regionPlace === seriesPlace ||
    regionPlace.startsWith(`${seriesPlace}-`) ||
    isParentCode(seriesPlace, regionPlace)
  );
}

/**
 * 都道府県コードと市区町村コードの親子関係（"JP-28" は "JP-28214" の親）。
 * 全国地方公共団体コードは、市区町村コードの上2桁が都道府県コード。
 */
function isParentCode(parent: string, child: string): boolean {
  const parentMatch = /^([A-Z]{2})-(\d{2})$/.exec(parent);
  const childMatch = /^([A-Z]{2})-(\d{5})$/.exec(child);
  if (parentMatch === null || childMatch === null) return false;
  return (
    parentMatch[1] === childMatch[1] && childMatch[2]?.startsWith(parentMatch[2] ?? "") === true
  );
}

/** その年の点を探す。ない年は undefined（前の年の値で埋めない。ルール1）。 */
function valueAt(series: IndicatorSeries, year: number): IndicatorValue | undefined {
  const point = series.points.find((candidate) => candidate.year === year);
  return point === undefined ? undefined : { value: point.value, kind: point.kind };
}

/**
 * 手順3：地域・街区の更新。史実データ＋主人公の影響（ずれ度として記録。D8）。
 *
 * 過去は史実データの値を読む（P3）。未来は地域別の将来推計（P7）。そのうえに、前の年の主人公の働きかけによる
 * ずれ（influence.ts）をかける。state の主人公は前の年を終えた状態なので、働きかけは翌年の街に表れる。
 * データのない年の指標は入れない（推測で埋めない。ルール1）。
 */
export function updateRegion(state: GameState, year: number, ctx: SimulationContext): GameState {
  const indicators: Record<string, IndicatorValue> = {};
  for (const series of ctx.data.indicators ?? []) {
    if (!appliesToRegion(series.place, state.region.place)) continue;
    const value = valueAt(series, year);
    if (value !== undefined) indicators[series.id] = value;
  }
  // 未来：地域別の将来推計（P7。実績のない年だけ。推計のない年は埋めない）
  const future =
    state.region.place === ctx.initial.homePlace ? worldTrackOf(ctx).region.get(year) : undefined;
  for (const [id, value] of Object.entries(future ?? {})) {
    indicators[id] ??= value;
  }
  const limits = influenceLimitsOf(ctx);
  const previous = state.region.offsets;
  const offsets = stepInfluence(previous, state.protagonist, limits);
  const influenced = applyInfluence(indicators, state.region.place, offsets, previous);
  const deviation = deviationOf(offsets, limits);
  return { ...state, region: { ...state.region, ...influenced, offsets, deviation } };
}
