import type { DataKind, InitialConditions } from "@toki/schema";
import type { SimulationContext } from "../core/context";
import { Rng } from "../core/rng";
import { firstFactYear, indicatorAt, LIFE_INDICATORS } from "./economy";
import { LIFE_PARAMS } from "./params";
import {
  EDUCATION_LABELS_JA,
  LIFE_STAGE_LABELS_JA,
  type EducationLevel,
  type LifeStage,
} from "./types";

/**
 * 昔の学校と、始まりの年より前の進路（P11。2026-12-27 承認）。
 * - 高校進学率が9割に届かない年に15歳になる人は、15歳でも進路（進学か就職か）を選ぶ
 * - 始まりの年（playFromYear）より前の進路は、同じ年代に生まれた人の実際の学歴の割合（1990年の国勢調査）や、
 *   その年の高校進学率を確率にして、シードつきの乱数で決める
 */

/** 生まれた年代ごとの最終学歴の割合の表（1990年の国勢調査）。 */
export const COHORT_EDUCATION_TABLE_ID = "jp.education_by_age_1990";

/** プレイヤーが選び始める年。省略時は最初の年から。 */
export function playFromYearOf(initial: InitialConditions): number {
  return initial.playFromYear ?? initial.startYear;
}

/** 進学の割合（%）と、その種類・出どころ。 */
export interface SchoolRate {
  readonly value: number;
  readonly kind: DataKind;
  /** indicator：その年の進学率 / cohort：同じ年代に生まれた人の最終学歴の割合 */
  readonly source: "indicator" | "cohort";
}

export interface CohortEducation {
  /** 中等教育（旧制中学・高校など）以上に進んだ人の割合（%） */
  readonly secondaryOrHigher: number;
  /** 高等教育（専門学校・短大・大学など）に進んだ人の割合（%） */
  readonly higher: number;
  readonly kind: DataKind;
}

/**
 * 同じ年代に生まれた人の最終学歴の割合。表は1990年10月1日の年齢の階級（30〜69歳）なので、
 * 「表の年 − 生まれた年」の年齢の階級を使う（1920年生まれは、いちばん上の65〜69歳の階級）。
 */
export function cohortEducation(
  ctx: SimulationContext,
  birthYear: number,
): CohortEducation | undefined {
  const table = (ctx.data.tables ?? []).find(({ id }) => id === COHORT_EDUCATION_TABLE_ID);
  if (table === undefined) return undefined;
  const age = Math.min(69, table.year - birthYear);
  const lower = Math.floor(age / 5) * 5;
  const band = `${lower}_${lower + 4}`;
  const share = (education: string): number | undefined =>
    table.rows.find((row) => row.dims.age === band && row.dims.education === education)?.value;
  const secondary = share("secondary");
  const higher = share("higher");
  if (secondary === undefined || higher === undefined) return undefined;
  return { secondaryOrHigher: secondary + higher, higher, kind: table.kind };
}

/** 15歳で進学した人の割合（%）。その年の高校進学率があればそれを、なければ同じ年代の人の学歴を使う。 */
export function highSchoolRate(ctx: SimulationContext, birthYear: number): SchoolRate | undefined {
  const year = birthYear + LIFE_PARAMS.stages.highSchoolAge;
  const rate = indicatorAt(ctx, LIFE_INDICATORS.highSchoolRate, year, "level");
  if (rate !== undefined) return { ...rate, source: "indicator" };
  const cohort = cohortEducation(ctx, birthYear);
  return cohort === undefined
    ? undefined
    : { value: cohort.secondaryOrHigher, kind: cohort.kind, source: "cohort" };
}

/** 18歳で大学・短大などに進んだ人の割合（%。同じ年に生まれた人すべてに対して）。 */
export function universityRate(ctx: SimulationContext, birthYear: number): SchoolRate | undefined {
  const year = birthYear + LIFE_PARAMS.stages.decisionAge;
  const rate = indicatorAt(ctx, LIFE_INDICATORS.universityRate, year, "level");
  if (rate !== undefined) return { ...rate, source: "indicator" };
  const cohort = cohortEducation(ctx, birthYear);
  return cohort === undefined
    ? undefined
    : { value: cohort.higher, kind: cohort.kind, source: "cohort" };
}

/**
 * 15歳で進路を選ぶ時代か。高校進学率の統計が始まる年より前か、進学率が highSchoolChoiceBelow % に届かない年。
 * 進学率のデータがまったくないときは、選ばない（高校へ進む）。
 */
export function isHighSchoolChoiceYear(ctx: SimulationContext, year: number): boolean {
  const first = firstFactYear(ctx, LIFE_INDICATORS.highSchoolRate);
  if (first === undefined) return false;
  if (year < first) return true;
  const rate = indicatorAt(ctx, LIFE_INDICATORS.highSchoolRate, year, "level");
  return rate !== undefined && rate.value < LIFE_PARAMS.schools.highSchoolChoiceBelow;
}

function draw(ctx: SimulationContext, year: number, id: string, probability: number): boolean {
  return Rng.forStream(ctx.seed, year, "life-path", id).chance(probability);
}

/** 回答のない15歳の進路：その時代に進学した人の割合を確率にして、乱数で決める。 */
export function drawHighSchool(ctx: SimulationContext, birthYear: number, year: number): boolean {
  const rate = highSchoolRate(ctx, birthYear);
  return rate === undefined || draw(ctx, year, "high-school", rate.value / 100);
}

/**
 * 始まりの年より前の18歳の進路：同じ年代に生まれて中等教育以上に進んだ人のうち、高等教育に進んだ人の割合を
 * 確率にして、乱数で決める。表がなければ就職とする。
 */
export function drawUniversity(ctx: SimulationContext, birthYear: number, year: number): boolean {
  const cohort = cohortEducation(ctx, birthYear);
  if (cohort === undefined || cohort.secondaryOrHigher <= 0) return false;
  return draw(ctx, year, "university", cohort.higher / cohort.secondaryOrHigher);
}

/** その時代の学校の名前（画面用。新制中学校は1947年4月、新制高等学校は1948年4月に始まった）。 */
export interface SchoolNames {
  /** 義務教育の学校 */
  readonly compulsory: string;
  /** 15〜17歳の学校 */
  readonly secondary: string;
  /** 18〜21歳の学校 */
  readonly higher: string;
  /** 1948年より前の、旧い制度か */
  readonly oldSystem: boolean;
}

export function schoolNamesIn(year: number): SchoolNames {
  const oldSystem = year < LIFE_PARAMS.schools.newHighSchoolFrom;
  return oldSystem
    ? {
        compulsory: "小学校・高等小学校など",
        secondary: "旧制の中学校・高等女学校・実業学校など",
        higher: "旧制の高等学校・専門学校・大学など",
        oldSystem,
      }
    : { compulsory: "中学校", secondary: "高校", higher: "大学", oldSystem };
}

/** その年の段階の名前（旧い学校制度の時代は、その時代の言い方にする）。 */
export function stageLabelIn(stage: LifeStage, year: number): string {
  if (schoolNamesIn(year).oldSystem) {
    if (stage === "high_school") return "中等学校の生徒（旧制）";
    if (stage === "university") return "高等教育の学生（旧制）";
  }
  return LIFE_STAGE_LABELS_JA[stage];
}

/** 学歴の名前。旧い学校制度の時代に入学した人は、その時代の言い方にする。 */
export function educationLabelFor(education: EducationLevel, birthYear: number): string {
  const { highSchoolAge, decisionAge } = LIFE_PARAMS.stages;
  if (education === "junior_high" && schoolNamesIn(birthYear + highSchoolAge).oldSystem) {
    return "義務教育まで（旧制）";
  }
  if (education === "high_school" && schoolNamesIn(birthYear + decisionAge).oldSystem) {
    return "中等学校卒（旧制）";
  }
  if (education === "university" && schoolNamesIn(birthYear + decisionAge).oldSystem) {
    return "高等教育卒（旧制の専門学校・大学など）";
  }
  return EDUCATION_LABELS_JA[education];
}
