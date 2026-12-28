import type { DataKind } from "@toki/schema";
import type { SimulationContext } from "../core/context";
import type { GameState } from "../core/state";
import { indicatorAt, indicatorTitle, LIFE_INDICATORS } from "./economy";
import { LIFE_PARAMS } from "./params";
import { highSchoolRate, isHighSchoolChoiceYear, universityRate } from "./schools";
import { averageEarnings, wageEducationOf } from "./wages";

/** 実際の多数派との比較（D7 ③）。 */
export interface MajorityComparison {
  /** 比べる項目（例："大学進学"） */
  readonly metric: string;
  readonly unit: string;
  readonly protagonist: number;
  readonly majority: number;
  /** 多数派の値の種類（統計の史実か、延ばしたシナリオか） */
  readonly majorityKind: DataKind;
  /** 多数派の値の求め方（画面に出す） */
  readonly basis: string;
}

/**
 * 手順7（前半）：多数派との比較の値を計算する。
 * - 15歳の年（高校進学率が9割に届かない時代だけ）：進学したか と、その時代に進学した人の割合
 * - 18歳の年：大学に進んだか と、その年の大学進学率（統計の始まる前は、同じ年代に生まれた人の学歴の割合）
 * - 働いている年：年収 と、同じ年齢・学歴の平均年収（統計から計算）
 * - 15〜64歳で学生でない年：失業したか と、その年の完全失業率
 */
export function compareWithMajority(
  state: GameState,
  year: number,
  ctx: SimulationContext,
): readonly MajorityComparison[] {
  const p = state.protagonist;
  if (p.age === null) return [];
  const comparisons: MajorityComparison[] = [];

  const cohortBasis = "1990年の国勢調査で、同じ年代に生まれた人のうち";
  if (p.age === LIFE_PARAMS.stages.highSchoolAge && isHighSchoolChoiceYear(ctx, year)) {
    const rate = highSchoolRate(ctx, p.birthYear);
    if (rate !== undefined) {
      comparisons.push({
        metric: "15歳で進学",
        unit: "%",
        protagonist: p.stage === "high_school" ? 100 : 0,
        majority: rate.value,
        majorityKind: rate.kind,
        basis:
          rate.source === "cohort"
            ? `${cohortBasis}、中等教育（旧制中学・高校など）以上を終えた人の割合`
            : `その年の「${indicatorTitle(ctx, LIFE_INDICATORS.highSchoolRate) ?? LIFE_INDICATORS.highSchoolRate}」`,
      });
    }
  }

  if (p.age === LIFE_PARAMS.stages.decisionAge) {
    const fromIndicator = indicatorAt(ctx, LIFE_INDICATORS.universityRate, year, "level", state);
    const rate = fromIndicator ?? universityRate(ctx, p.birthYear);
    if (rate !== undefined) {
      comparisons.push({
        metric: "大学進学",
        unit: "%",
        protagonist: p.stage === "university" ? 100 : 0,
        majority: rate.value,
        majorityKind: rate.kind,
        basis:
          fromIndicator === undefined
            ? `${cohortBasis}、高等教育（専門学校・短大・大学など）を終えた人の割合`
            : `その年の「${indicatorTitle(ctx, LIFE_INDICATORS.universityRate) ?? LIFE_INDICATORS.universityRate}」`,
      });
    }
  }

  if ((p.stage === "working" || p.stage === "unemployed") && p.money?.gross.status === "ok") {
    const average = averageEarnings(ctx, wageEducationOf(p.education), p.age, year, state);
    if (average !== undefined) {
      comparisons.push({
        metric: "年収（同じ年齢・学歴の平均）",
        unit: "円/年",
        protagonist: p.money.gross.amount,
        majority: Math.round(average.pay.scheduled + average.pay.bonus),
        majorityKind: average.kind,
        basis:
          "2025年の賃金構造基本統計調査の年齢・学歴別の年収 × 名目賃金指数（その年 ÷ 2025年）。年収の形が全期間で同じとするのはゲームの決まり",
      });
    }
  }

  if (
    p.age >= LIFE_PARAMS.stages.highSchoolAge &&
    p.age < LIFE_PARAMS.stages.retirementAge &&
    (p.stage === "working" || p.stage === "unemployed")
  ) {
    const rate = indicatorAt(ctx, LIFE_INDICATORS.unemploymentRate, year, "level", state);
    if (rate !== undefined) {
      comparisons.push({
        metric: "失業",
        unit: "%",
        protagonist: p.stage === "unemployed" ? 100 : 0,
        majority: rate.value,
        majorityKind: rate.kind,
        basis: `その年の「${indicatorTitle(ctx, LIFE_INDICATORS.unemploymentRate) ?? LIFE_INDICATORS.unemploymentRate}」`,
      });
    }
  }

  return comparisons;
}
