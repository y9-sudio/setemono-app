import type { DataKind } from "@toki/schema";
import type { SimulationContext } from "../core/context";
import type { GameState } from "../core/state";
import { indicatorAt, indicatorTitle, LIFE_INDICATORS } from "./economy";
import { LIFE_PARAMS } from "./params";
import { averageEarnings } from "./wages";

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
 * - 18歳の年：大学に進んだか と、その年の大学進学率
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

  if (p.age === LIFE_PARAMS.stages.decisionAge) {
    const rate = indicatorAt(ctx, LIFE_INDICATORS.universityRate, year, "level", state);
    if (rate !== undefined) {
      comparisons.push({
        metric: "大学進学",
        unit: "%",
        protagonist: p.stage === "university" ? 100 : 0,
        majority: rate.value,
        majorityKind: rate.kind,
        basis: `その年の「${indicatorTitle(ctx, LIFE_INDICATORS.universityRate) ?? LIFE_INDICATORS.universityRate}」`,
      });
    }
  }

  if ((p.stage === "working" || p.stage === "unemployed") && p.money?.gross.status === "ok") {
    const education = p.education === "university" ? "university" : "high_school";
    const average = averageEarnings(ctx, education, p.age, year, state);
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
