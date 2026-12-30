import {
  INFLUENCE_TARGETS,
  type DataKind,
  type InfluenceLimits,
  type InfluenceTarget,
  type TownAction,
} from "@toki/schema";
import type { SimulationContext } from "../core/context";
import type { GameState, IndicatorValue, IndicatorValues } from "../core/state";
import { effort } from "../life/events";
import type { ProtagonistState } from "../life/types";
import { isInHomeTown } from "./place";
import { INFLUENCE_PARAMS, type Role, type TownActionRule } from "./params";

/**
 * 主人公が街を動かす計算（D8）。設計は region/DESIGN.md。
 *
 * 「ずれ」（offsets）は、史実（未来は公式の推計）の値からどれだけ離れたか。人口・小売・地価は割合（%）、
 * 年齢の割合はポイント。前の年の主人公の立場・能力・努力で決まり、翌年の街に表れる。
 * 何もしなければずれは 0 のままで、街は史実のとおりになる（ルール4）。
 */
export type InfluenceOffsets = Readonly<Record<InfluenceTarget, number>>;

export const NO_OFFSETS: InfluenceOffsets = {
  population: 0,
  retail_sales: 0,
  land_price: 0,
  child_share: 0,
  aging_rate: 0,
};

export function influenceLimitsOf(ctx: SimulationContext): InfluenceLimits | undefined {
  return ctx.data.influenceLimits?.find((limits) => limits.place === ctx.initial.homePlace);
}

/** 街に住んでいるか（別の市に家を買ったら、地域の立場では働きかけられない）。 */
export function livesInTown(protagonist: ProtagonistState, place: string): boolean {
  return protagonist.home === null || isInHomeTown(protagonist.home.purchase.place, place);
}

export interface RoleStrength {
  readonly role: Role;
  /** 立場の力 × 能力 × 努力（0〜1）。1 ＝ 1年の上限いっぱい */
  readonly strength: number;
}

const BUSINESS_ROLES: readonly Role[] = ["shop_owner", "executive", "developer"];

/** いまの立場ごとの力（地域の立場と商売の立場。両方あることもある）。 */
export function roleStrengths(protagonist: ProtagonistState, place: string): RoleStrength[] {
  if (protagonist.allocation === null) return [];
  const p = INFLUENCE_PARAMS;
  const community = effort(protagonist.allocation, "community");
  const work = effort(protagonist.allocation, "work");
  const of = (role: Role): RoleStrength => {
    const business = BUSINESS_ROLES.includes(role);
    const office = role === "city_councilor" || role === "mayor";
    const share = business
      ? work / p.businessFullEffort
      : office
        ? (community + work) / p.publicOfficeFullEffort
        : community / p.civicFullEffort;
    const ability = business ? protagonist.abilities.work : protagonist.abilities.influence;
    return { role, strength: p.rolePower[role] * (ability / 100) * Math.min(1, share) };
  };
  return [
    ...(livesInTown(protagonist, place) ? [of(protagonist.position)] : []),
    ...(protagonist.business === null ? [] : [of(protagonist.business.type)]),
  ];
}

function ruleOf(action: TownAction): TownActionRule | null {
  return action === "none" ? null : INFLUENCE_PARAMS.actions[action];
}

/** その働きかけに使える立場のうち、一番力の強いもの。どの立場でもできなければ null。 */
export function strengthFor(
  protagonist: ProtagonistState,
  action: TownAction,
  place: string,
): RoleStrength | null {
  const rule = ruleOf(action);
  if (rule === null) return null;
  return roleStrengths(protagonist, place)
    .filter(({ role }) => rule.roles.includes(role))
    .reduce<RoleStrength | null>(
      (best, item) => (best === null || item.strength > best.strength ? item : best),
      null,
    );
}

/** その働きかけを選べるか（やめるのはいつでもできる）。 */
export function canTakeTownAction(
  protagonist: ProtagonistState,
  action: TownAction,
  place: string,
): boolean {
  const rule = ruleOf(action);
  if (rule === null) return true;
  return (
    (livesInTown(protagonist, place) && rule.roles.includes(protagonist.position)) ||
    (protagonist.business !== null && rule.roles.includes(protagonist.business.type))
  );
}

/** その働きかけで、1年でずれに足される大きさ（指標ごと）。 */
export function yearlyPush(
  protagonist: ProtagonistState,
  action: TownAction,
  limits: InfluenceLimits,
): InfluenceOffsets {
  const strength = strengthFor(protagonist, action, limits.place)?.strength ?? 0;
  const effects = ruleOf(action)?.effects ?? {};
  const push = { ...NO_OFFSETS };
  for (const limit of limits.limits) {
    const effect = (effects[limit.target] ?? 0) * strength;
    if (effect !== 0) push[limit.target] = limit.annual * effect;
  }
  return push;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** これより小さいずれは 0 とみなす */
const NEGLIGIBLE = 1e-6;

/** 前の年の主人公の働きかけで、ずれを1年分進める（1年の上限と累計の上限の中。ルール5）。 */
export function stepInfluence(
  previous: InfluenceOffsets,
  protagonist: ProtagonistState,
  limits: InfluenceLimits | undefined,
): InfluenceOffsets {
  if (limits === undefined) return previous;
  const push = yearlyPush(protagonist, protagonist.townAction, limits);
  const next = { ...NO_OFFSETS };
  for (const { target, annual, cumulative } of limits.limits) {
    const before = previous[target];
    const change = clamp(push[target] - before * INFLUENCE_PARAMS.returnRate, -annual, annual);
    const value = clamp(before + change, -cumulative, cumulative);
    next[target] = Math.abs(value) < NEGLIGIBLE ? 0 : value;
  }
  return next;
}

/** 史実からのずれ度（D8）：指標ごとの「ずれ ÷ 累計の上限」の平均。0 ＝ 史実のまま、100 ＝ 全部の指標が上限。 */
export function deviationOf(
  offsets: InfluenceOffsets,
  limits: InfluenceLimits | undefined,
): number {
  if (limits === undefined) return 0;
  const sum = limits.limits.reduce(
    (total, limit) => total + Math.abs(offsets[limit.target]) / limit.cumulative,
    0,
  );
  return (100 * sum) / INFLUENCE_TARGETS.length;
}

/** ずれた値の種類（ルール2）：史実は改変に、公式の推計・延長はシナリオになる。 */
export function influencedKind(kind: DataKind): DataKind {
  return kind === "fact" || kind === "counterfactual" ? "counterfactual" : "scenario";
}

function rounded(value: number, digits: number): number {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}

/** 丸めて元の値と同じなら、元の値と種類のまま返す（桁に出ないずれで「改変」にしない）。 */
function replaced(original: IndicatorValue, value: number, digits: number): IndicatorValue {
  const next = rounded(value, digits);
  return next === rounded(original.value, digits)
    ? original
    : { value: next, kind: influencedKind(original.kind) };
}

/** 値に割合のずれ（%）をかける。 */
export function shiftByPercent(original: IndicatorValue, percent: number): IndicatorValue {
  return percent === 0 ? original : replaced(original, original.value * (1 + percent / 100), 0);
}

/** 割合の指標（%）に、ポイントのずれを足す。 */
export function shiftByPoints(original: IndicatorValue, points: number): IndicatorValue {
  return points === 0 ? original : replaced(original, clamp(original.value + points, 0, 100), 2);
}

/** 指標の名前（場所の部分を除いた ID。例：population）に、ずれをかける。関係のない指標はそのまま返す。 */
export function influencedIndicator(
  name: string,
  value: IndicatorValue,
  offsets: InfluenceOffsets,
  previous: InfluenceOffsets = offsets,
): IndicatorValue {
  // 世帯数と、建て方別の世帯数は、人口と同じ割合で動かす（1世帯の人数と建て方の割合は変えない）
  if (name === "population" || name === "households" || name.startsWith("main_households_")) {
    return shiftByPercent(value, offsets.population);
  }
  switch (name) {
    case "retail_sales":
    case "retail_sales_since_2012":
      // 2012年からは調査の方法が違うので別の指標（P14）。主人公の影響は同じ割合でかける
      return shiftByPercent(value, offsets.retail_sales);
    case "residential_land_price":
    case "residential_land_price_before_1983":
      // 1983年より前は調べた地点の違う別の指標（P18）。主人公の影響は同じ割合でかける
      return shiftByPercent(value, offsets.land_price);
    case "residential_land_price_change": {
      const ratio = (1 + offsets.land_price / 100) / (1 + previous.land_price / 100);
      return ratio === 1 ? value : replaced(value, ((1 + value.value / 100) * ratio - 1) * 100, 1);
    }
    case "child_population_share":
      return shiftByPoints(value, offsets.child_share);
    case "aging_rate":
      return shiftByPoints(value, offsets.aging_rate);
    case "working_age_share":
      // 3区分の合計は変えない
      return shiftByPoints(value, -(offsets.child_share + offsets.aging_rate));
    default:
      return value;
  }
}

export interface InfluencedIndicators {
  readonly indicators: IndicatorValues;
  /** 主人公の影響で変わった指標の、もとの値（史実・推計） */
  readonly base: IndicatorValues;
}

/** その年の舞台の市の指標に、ずれを反映する（県の指標は動かさない）。 */
export function applyInfluence(
  original: IndicatorValues,
  place: string,
  offsets: InfluenceOffsets,
  previous: InfluenceOffsets,
): InfluencedIndicators {
  const prefix = `${place.toLowerCase()}.`;
  const indicators: Record<string, IndicatorValue> = {};
  const base: Record<string, IndicatorValue> = {};
  for (const [id, value] of Object.entries(original)) {
    const next = id.startsWith(prefix)
      ? influencedIndicator(id.slice(prefix.length), value, offsets, previous)
      : value;
    indicators[id] = next;
    if (next !== value) base[id] = value;
  }
  return { indicators, base };
}

/**
 * ある年の街のずれ。その年の状態ならそのまま、前の年を終えた状態なら1年進めて求める
 * （家を買う見積もりは前の年を終えた状態で行うため）。それ以外の年は分からないので undefined。
 */
export function offsetsInYear(
  ctx: SimulationContext,
  state: GameState,
  year: number,
): InfluenceOffsets | undefined {
  if (state.year === year) return state.region.offsets;
  if (state.year === year - 1) {
    return stepInfluence(state.region.offsets, state.protagonist, influenceLimitsOf(ctx));
  }
  return undefined;
}
