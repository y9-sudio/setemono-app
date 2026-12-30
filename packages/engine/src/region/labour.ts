import type { CrossSectionTable, JobIndustry } from "@toki/schema";
import type { SimulationContext } from "../core/context";
import type { IndicatorValue, IndicatorValues } from "../core/state";
import { indicatorAt, LIFE_INDICATORS, placeTableById } from "../life/economy";
import type { ProtagonistState } from "../life/types";
import { clamp, RATE_LIMITS } from "../macro/limits";
import type { OverseasImpact } from "../macro/overseas-demand";
import { worldTrackOf } from "../scenario/track";
import { isInHomeTown } from "./place";

/**
 * 街と仕事に、失業と海外の出来事が届く計算（P21。DESIGN.md「街と仕事に届く海外の動き」）。
 *
 *   街の失業率 ＝ 街の倍率 × {全国の失業率 ＋（街の産業の倍率 − 1）× 海外から来た失業率の変化}
 *
 * - 街の倍率：国勢調査の失業率の、全国に対する比（1980〜2020年の5年ごと）
 * - 産業の倍率：産業連関表（2020年）の「付加価値のうち輸出が生んだ割合」の、全産業の平均に対する比
 * - 海外から来た失業率の変化：改変世界モードで、海外の「もしも」が変えた分だけ。選ばなければ 0
 */

export const VALUE_ADDED_TABLE_ID = "jp.value_added_by_industry_and_demand";
export const CENSUS_UNEMPLOYMENT = "census_unemployment_rate";
export const SECONDARY_SHARE = "secondary_industry_share";
export const MANUFACTURING_WORKERS = "manufacturing_workers";
export const RECENT_RETAIL_SALES = "retail_sales_since_2012";

/** 輸出の増減が届く強さの、全産業の平均に対する倍率。 */
export interface ExportReliance {
  readonly manufacturing: number;
  /** 製造業以外の全体 */
  readonly other: number;
  /** 第2次産業（鉱業・製造業・建設） */
  readonly secondary: number;
  /** 第2次産業以外の全体 */
  readonly nonSecondary: number;
}

const SECONDARY_INDUSTRIES: ReadonlySet<string> = new Set([
  "mining",
  "manufacturing",
  "construction",
]);

/** 産業連関表から倍率を計算する。 */
export function exportRelianceOf(table: CrossSectionTable): ExportReliance {
  const share = (include: (industry: string) => boolean): number => {
    const sum = (demand: string): number =>
      table.rows
        .filter(({ dims }) => dims.demand === demand && include(dims.industry ?? ""))
        .reduce((total, row) => total + row.value, 0);
    return sum("exports") / sum("all");
  };
  const average = share(() => true);
  return {
    manufacturing: share((i) => i === "manufacturing") / average,
    other: share((i) => i !== "manufacturing") / average,
    secondary: share((i) => SECONDARY_INDUSTRIES.has(i)) / average,
    nonSecondary: share((i) => !SECONDARY_INDUSTRIES.has(i)) / average,
  };
}

/** 街に、第2次産業で働く人が全国より多いほど大きい倍率（全国と同じ割合なら 1）。 */
export function townExportFactor(
  reliance: ExportReliance,
  townShare: number,
  nationalShare: number,
): number {
  const mix = (share: number): number =>
    (share * reliance.secondary + (100 - share) * reliance.nonSecondary) / 100;
  return mix(townShare) / mix(nationalShare);
}

/** 街（または業種）の失業率（%）。海外から来た変化は、産業の倍率の分だけ全国より大きく（小さく）届く。 */
export function localUnemployment(
  national: number,
  townRatio: number,
  factor: number,
  overseasChange: number,
): number {
  return clamp(
    townRatio * (national + (factor - 1) * overseasChange),
    RATE_LIMITS.unemployment.min,
    RATE_LIMITS.unemployment.max,
  );
}

const relianceCache = new WeakMap<object, ExportReliance | null>();

function relianceIn(ctx: SimulationContext): ExportReliance | undefined {
  const { tables } = ctx.data;
  if (tables === undefined) return undefined;
  let reliance = relianceCache.get(tables);
  if (reliance === undefined) {
    const table = tables.find((candidate) => candidate.id === VALUE_ADDED_TABLE_ID);
    reliance = table === undefined ? null : exportRelianceOf(table);
    relianceCache.set(tables, reliance);
  }
  return reliance ?? undefined;
}

type Points = readonly (readonly [number, number])[];
const pointsCache = new WeakMap<object, Map<string, Points>>();

/**
 * 国勢調査の指標の点（年の順）。市区町村の値は、いつも全部を読み込む「場所ごとの表」から読む。指標のほうは、画面では
 * 舞台の市の分しか読み込まないので、それで計算すると、読み込んだ街によって結果が変わってしまう（ルール3）。
 */
function censusPoints(ctx: SimulationContext, name: string, place: string): Points {
  let cache = pointsCache.get(ctx.data);
  if (cache === undefined) {
    cache = new Map();
    pointsCache.set(ctx.data, cache);
  }
  const key = `${place}/${name}`;
  const known = cache.get(key);
  if (known !== undefined) return known;
  const series =
    place === "JP"
      ? (ctx.data.indicators ?? []).find(({ id }) => id === `jp.${name}`)
      : placeTableById(ctx, `jp.${name}_by_municipality`)?.places[place];
  const points = (series?.points ?? []).map(({ year, value }) => [year, value] as const);
  cache.set(key, points);
  return points;
}

/**
 * 調査の年のあいだは直線でつなぎ、最初の調査より前は最初の値、最後の調査より後は最後の値を使う
 * （計算のためのゲームの決まり。指標としては画面に出さない）。
 */
export function interpolate(
  points: readonly (readonly [number, number])[],
  year: number,
): number | undefined {
  const next = points.find(([y]) => y >= year);
  const previous = points.findLast(([y]) => y <= year);
  if (next === undefined || previous === undefined) return (next ?? previous)?.[1];
  if (next[0] === previous[0]) return next[1];
  const weight = (year - previous[0]) / (next[0] - previous[0]);
  return previous[1] + weight * (next[1] - previous[1]);
}

/** 街の失業率の、全国に対する倍率。街のデータがなければ 1（全国と同じ）。 */
export function townUnemploymentRatio(ctx: SimulationContext, place: string, year: number): number {
  const town = interpolate(censusPoints(ctx, CENSUS_UNEMPLOYMENT, place), year);
  const nation = interpolate(censusPoints(ctx, CENSUS_UNEMPLOYMENT, "JP"), year);
  return town === undefined || nation === undefined ? 1 : town / nation;
}

/** その業種（省略すると街の全体）に、輸出の増減が届く倍率。データがなければ 1（全国の平均と同じ）。 */
export function exportFactor(
  ctx: SimulationContext,
  place: string,
  year: number,
  industry?: JobIndustry,
): number {
  const reliance = relianceIn(ctx);
  if (reliance === undefined) return 1;
  if (industry !== undefined) return reliance[industry];
  const town = interpolate(censusPoints(ctx, SECONDARY_SHARE, place), year);
  const nation = interpolate(censusPoints(ctx, SECONDARY_SHARE, "JP"), year);
  return town === undefined || nation === undefined ? 1 : townExportFactor(reliance, town, nation);
}

/** 主人公が住んでいる街（失業のデータのある舞台の市区町村の中なら、その市区町村のコード）。 */
export function residenceOf(
  ctx: SimulationContext,
  protagonist: Pick<ProtagonistState, "home">,
): string {
  const { homePlace } = ctx.initial;
  const place = protagonist.home?.purchase.place;
  if (place === undefined || isInHomeTown(place, homePlace)) return homePlace;
  const towns = placeTableById(ctx, `jp.${CENSUS_UNEMPLOYMENT}_by_municipality`)?.places ?? {};
  return Object.keys(towns).find((town) => isInHomeTown(place, town)) ?? place;
}

const NO_IMPACT: OverseasImpact = { demand: 0, unemployment: 0 };

/** その年に、海外の「もしも」が日本の需要と失業率を変えた分。 */
export function overseasImpactAt(ctx: SimulationContext, year: number): OverseasImpact {
  return worldTrackOf(ctx).overseas.get(year) ?? NO_IMPACT;
}

/** その街（と業種）の失業率（%、ゲームの計算）。全国の失業率のない年は undefined。 */
export function unemploymentIn(
  ctx: SimulationContext,
  place: string,
  year: number,
  industry?: JobIndustry,
): IndicatorValue | undefined {
  const id = LIFE_INDICATORS.unemploymentRate;
  // 改変世界モード・未来では、計算した全国の値を使う
  const national =
    worldTrackOf(ctx).layers.get(year)?.JP[id] ?? indicatorAt(ctx, id, year, "level");
  if (national === undefined) return undefined;
  return {
    value: localUnemployment(
      national.value,
      townUnemploymentRatio(ctx, place, year),
      exportFactor(ctx, place, year, industry),
      overseasImpactAt(ctx, year).unemployment,
    ),
    kind: national.kind,
  };
}

/**
 * 海外の「もしも」が、街の工場で働く人の数と小売の売り上げを変える割合（%）。
 * 工場で働く人は、製造業の失業率が上がった分だけ減る。小売は、街の所得と同じ割合で動く（ゲームの仮定）。
 */
export function townOverseasChange(
  ctx: SimulationContext,
  place: string,
  year: number,
): { readonly workers: number; readonly retail: number } {
  const { demand, unemployment } = overseasImpactAt(ctx, year);
  return {
    workers: -exportFactor(ctx, place, year, "manufacturing") * unemployment,
    retail: exportFactor(ctx, place, year) * demand,
  };
}

/** 街の指標のうち、工場で働く人の数と小売の売り上げに、海外から届いた分をかける。0 の年は何も変えない。 */
export function applyOverseasToTown(
  indicators: IndicatorValues,
  ctx: SimulationContext,
  place: string,
  year: number,
): IndicatorValues {
  const change = townOverseasChange(ctx, place, year);
  const out: Record<string, IndicatorValue> = { ...indicators };
  for (const [key, percent] of [
    [MANUFACTURING_WORKERS, change.workers],
    [RECENT_RETAIL_SALES, change.retail],
  ] as const) {
    const id = `${place.toLowerCase()}.${key}`;
    const value = out[id];
    if (value === undefined || percent === 0) continue;
    out[id] = { value: value.value * (1 + percent / 100), kind: "counterfactual" };
  }
  return out;
}
