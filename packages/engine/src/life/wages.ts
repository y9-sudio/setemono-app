import type { CrossSectionTable, DataKind } from "@toki/schema";
import type { SimulationContext } from "../core/context";
import type { GameState } from "../core/state";
import type { Pay } from "../rules/payroll";
import { indicatorAt, LIFE_INDICATORS } from "./economy";
import { LIFE_PARAMS } from "./params";
import type { EducationLevel } from "./types";

/**
 * 年齢・学歴別の年収。2025年の賃金構造基本統計調査の断面（千円/年）に、
 * 名目賃金指数の比（その年 ÷ 断面の年）をかける。年収の形が全期間で同じとするのはゲームの決まり。
 */

export const EARNINGS_TABLE_ID = "jp.annual_earnings_by_age_education";

/** 賃金の表の学歴（"all" は学歴計）。 */
export type WageEducation = "all" | "junior_high" | "high_school" | "university";

/** 主人公の学歴を、賃金の表の学歴に対応させる。 */
export function wageEducationOf(education: EducationLevel): WageEducation {
  return education === "none" ? "high_school" : education;
}

export function ageBand(age: number): string {
  if (age < 20) return "15_19";
  if (age >= 70) return "70_plus";
  const lower = Math.floor(age / 5) * 5;
  return `${lower}_${lower + 4}`;
}

function earningsTable(ctx: SimulationContext): CrossSectionTable | undefined {
  return (ctx.data.tables ?? []).find((table) => table.id === EARNINGS_TABLE_ID);
}

function cell(
  table: CrossSectionTable,
  education: WageEducation,
  band: string,
  component: string,
): number | undefined {
  return table.rows.find(
    (row) =>
      row.dims.education === education && row.dims.age === band && row.dims.component === component,
  )?.value;
}

/** 統計の平均の年収（円/年）と、その種類。データがないときは undefined。 */
export interface AverageEarnings {
  readonly pay: Pay;
  readonly kind: DataKind;
}

export function averageEarnings(
  ctx: SimulationContext,
  education: WageEducation,
  age: number,
  year: number,
  state?: GameState,
): AverageEarnings | undefined {
  const table = earningsTable(ctx);
  if (table === undefined) return undefined;
  const band = ageBand(age);
  const scheduled = cell(table, education, band, "scheduled");
  const bonus = cell(table, education, band, "bonus");
  if (scheduled === undefined || bonus === undefined) return undefined;
  const indexNow = indicatorAt(ctx, LIFE_INDICATORS.wageIndex, year, "growth", state);
  const indexBase = indicatorAt(ctx, LIFE_INDICATORS.wageIndex, table.year, "growth");
  if (indexNow === undefined || indexBase === undefined) return undefined;
  const ratio = (indexNow.value / indexBase.value) * 1000; // 千円 → 円
  return {
    pay: { scheduled: scheduled * ratio, bonus: bonus * ratio },
    kind: indexNow.kind,
  };
}

/** 仕事の力による年収の倍率（50点で1倍）。 */
export function skillFactor(workSkill: number): number {
  return 1 + (LIFE_PARAMS.wages.skillSpread * (workSkill - 50)) / 50;
}

export function scalePay(pay: Pay, factor: number): Pay {
  return { scheduled: Math.round(pay.scheduled * factor), bonus: Math.round(pay.bonus * factor) };
}
