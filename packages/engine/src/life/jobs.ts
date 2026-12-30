import type {
  CrossSectionTable,
  DataKind,
  EmploymentType,
  FirmSize,
  JobApplication,
  JobIndustry,
} from "@toki/schema";
import type { SimulationContext } from "../core/context";
import type { GameState } from "../core/state";
import { outcomeChance } from "./course";
import { indicatorAt } from "./economy";
import { LIFE_PARAMS } from "./params";
import { ageBand, EARNINGS_TABLE_ID } from "./wages";

/**
 * 就職のズームイン（P5）。企業規模・雇用形態ごとの年収の差は、賃金構造基本統計調査（2025年）の
 * 「その企業規模・雇用形態の年収 ÷ 全体（企業規模計・雇用形態計）の年収」を年齢階級ごとに求め、
 * 毎月の給与と賞与に分けて学歴別の年収にかける。業種（製造業・それ以外。P21）の差も同じやり方でかける。採用されるかどうかは、有効求人倍率と仕事の力で決まる
 * （確率の式はゲームの決まり）。
 */

export const EMPLOYMENT_EARNINGS_TABLE_ID = "jp.annual_earnings_by_age_employment_firm_size";
export const INDUSTRY_EARNINGS_TABLE_ID = "jp.annual_earnings_by_age_industry";
export const JOB_OPENINGS_RATIO_ID = "jp.job_openings_ratio";
export const JOB_APPLICATION_OUTCOME_ID = "job-application";

/** いまの勤め先（null は「統計の平均」の働き方。応募していない人・失業した後）。 */
export interface JobPosition {
  readonly firmSize: FirmSize;
  readonly employment: EmploymentType;
  /** 業種（P21）。決めずに応募したときはない */
  readonly industry?: JobIndustry | undefined;
  /** 採用された年 */
  readonly since: number;
}

/** その年の応募の結果。 */
export interface JobApplicationResult {
  readonly application: JobApplication;
  /** 採用の確率（0〜1）。データがなくて計算できなかったときは null（応募しなかったことにする） */
  readonly probability: number | null;
  readonly hired: boolean;
  /** 使った有効求人倍率 */
  readonly openingsRatio: { readonly value: number; readonly kind: DataKind } | null;
}

/** 年収の倍率（毎月の給与・賞与それぞれ）。 */
export interface PayFactor {
  readonly scheduled: number;
  readonly bonus: number;
}

function tableById(ctx: SimulationContext, id: string): CrossSectionTable | undefined {
  return (ctx.data.tables ?? []).find((table) => table.id === id);
}

function value(
  table: CrossSectionTable,
  match: Readonly<Record<string, string>>,
): number | undefined {
  return table.rows.find((row) =>
    Object.entries(match).every(([dim, wanted]) => row.dims[dim] === wanted),
  )?.value;
}

/** 勤め先による年収の倍率。job が null なら1倍。表に値がない年齢階級は undefined。 */
export function jobPayFactor(
  ctx: SimulationContext,
  job: Pick<JobPosition, "firmSize" | "employment" | "industry"> | null,
  age: number,
): PayFactor | undefined {
  if (job === null) return { scheduled: 1, bonus: 1 };
  const detail = tableById(ctx, EMPLOYMENT_EARNINGS_TABLE_ID);
  const total = tableById(ctx, EARNINGS_TABLE_ID);
  if (detail === undefined || total === undefined) return undefined;
  const age5 = ageBand(age);
  const { industry } = job;
  const industryTable =
    industry === undefined ? undefined : tableById(ctx, INDUSTRY_EARNINGS_TABLE_ID);
  /** 業種の年収 ÷ 全業種の年収。業種を決めていなければ1倍 */
  const industryFactor = (component: string): number | undefined => {
    if (industry === undefined) return 1;
    if (industryTable === undefined) return undefined;
    const mine = value(industryTable, { industry, age: age5, component });
    const all = value(industryTable, { industry: "all", age: age5, component });
    return mine === undefined || all === undefined || all <= 0 ? undefined : mine / all;
  };
  const factor = (component: string): number | undefined => {
    const mine = value(detail, {
      employment: job.employment,
      firm_size: job.firmSize,
      age: age5,
      component,
    });
    const all = value(total, { education: "all", age: age5, component });
    const byIndustry = industryFactor(component);
    return mine === undefined || all === undefined || all <= 0 || byIndustry === undefined
      ? undefined
      : (mine / all) * byIndustry;
  };
  const scheduled = factor("scheduled");
  const bonus = factor("bonus");
  return scheduled === undefined || bonus === undefined ? undefined : { scheduled, bonus };
}

/** 採用の確率（ゲームの決まり。params.ts の jobs）。 */
export function hiringProbability(
  application: JobApplication,
  openingsRatio: number,
  workSkill: number,
): number {
  const j = LIFE_PARAMS.jobs;
  const base = j.baseChance[application.employment][application.firmSize];
  const p = base + j.openingsWeight * (openingsRatio - 1) + (j.skillWeight * (workSkill - 50)) / 50;
  return Math.min(j.maxChance, Math.max(j.minChance, p));
}

/** その年の有効求人倍率（データの最後の年より後は直近10年の平均が続く標準シナリオ）。 */
export function openingsRatioAt(
  ctx: SimulationContext,
  year: number,
  state?: GameState,
): { value: number; kind: DataKind } | undefined {
  return indicatorAt(ctx, JOB_OPENINGS_RATIO_ID, year, "level", state);
}

/** 応募を判定する（乱数は用途別の系列。他の判定に影響しない）。 */
export function resolveJobApplication(
  ctx: SimulationContext,
  year: number,
  application: JobApplication,
  workSkill: number,
  state?: GameState,
): JobApplicationResult {
  const ratio = openingsRatioAt(ctx, year, state);
  if (ratio === undefined) {
    return { application, probability: null, hired: false, openingsRatio: null };
  }
  const probability = hiringProbability(application, ratio.value, workSkill);
  const hired = outcomeChance(ctx, year, JOB_APPLICATION_OUTCOME_ID, probability);
  return { application, probability, hired, openingsRatio: ratio };
}
