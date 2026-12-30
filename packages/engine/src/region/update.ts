import type { IndicatorSeries } from "@toki/schema";
import type { SimulationContext } from "../core/context";
import type { GameState, IndicatorValue } from "../core/state";
import { worldTrackOf } from "../scenario/track";
import { applyInfluence, deviationOf, influenceLimitsOf, stepInfluence } from "./influence";
import { applyOverseasToTown } from "./labour";
import { appliesToRegion, cachedByRegion } from "./place";

export { appliesToRegion };

const seriesOfRegion = cachedByRegion<IndicatorSeries>(appliesToRegion);
const NO_SERIES: readonly IndicatorSeries[] = [];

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
  for (const series of seriesOfRegion(ctx.data.indicators ?? NO_SERIES, state.region.place)) {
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
  // 海外の「もしも」が届いた分（P21）。主人公の影響は、そのうえにかける
  const reached = applyOverseasToTown(indicators, ctx, state.region.place, year);
  const influenced = applyInfluence(reached, state.region.place, offsets, previous);
  const deviation = deviationOf(offsets, limits);
  return { ...state, region: { ...state.region, ...influenced, offsets, deviation } };
}
