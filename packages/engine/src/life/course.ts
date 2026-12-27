import type { SimulationContext } from "../core/context";
import type { FiredEvent } from "../core/interrupts";
import { Rng } from "../core/rng";
import { LIFE_EVENT_IDS, universityPassProbability } from "./events";
import { LIFE_PARAMS } from "./params";
import { playFromYearOf } from "./schools";
import type { CareerPath, EducationLevel, LifeStage, ProtagonistState } from "./types";

/** その年の年齢・段階・進路・学歴。 */
export interface LifeCourse {
  readonly age: number | null;
  readonly stage: LifeStage;
  readonly path: CareerPath;
  readonly education: EducationLevel;
  /** 大学を受けて不合格だった年は true（その年から就職する） */
  readonly failedUniversity: boolean;
}

export function firedEvent(events: readonly FiredEvent[], id: string): FiredEvent | undefined {
  return events.find((event) => event.origin === "life" && event.id === id);
}

/** 乱数で決まる結果（合格・当選）。用途別の系列を使い、他の判定の乱数に影響しない。 */
export function outcomeChance(
  ctx: SimulationContext,
  year: number,
  id: string,
  probability: number,
): boolean {
  return Rng.forStream(ctx.seed, year, "life-outcome", id).chance(probability);
}

/**
 * 年齢と、その年の節目（進路・失業）から、段階を決める。
 * 前の年の主人公の状態（prev）は書き換えない。
 */
export function lifeCourse(
  prev: ProtagonistState,
  year: number,
  events: readonly FiredEvent[],
  ctx: SimulationContext,
): LifeCourse {
  const age = year - prev.birthYear;
  if (prev.deathYear !== null) {
    const { path, education } = prev;
    return { age: null, stage: "deceased", path, education, failedUniversity: false };
  }
  const s = LIFE_PARAMS.stages;
  if (age < 0) {
    return {
      age: null,
      stage: "unborn",
      path: prev.path,
      education: prev.education,
      failedUniversity: false,
    };
  }
  if (age < s.highSchoolAge) {
    return { age, stage: "child", path: prev.path, education: "none", failedUniversity: false };
  }
  const lostJob = firedEvent(events, LIFE_EVENT_IDS.jobLoss) !== undefined;
  // 15歳で就職した人（P11）。18歳の進路は選ばず、中学卒のまま働く
  const leavesSchool = firedEvent(events, LIFE_EVENT_IDS.highSchool)?.appliedOption === "work";
  if (leavesSchool || prev.education === "junior_high") {
    const stage =
      age >= s.retirementAge ? "retired" : lostJob ? ("unemployed" as const) : ("working" as const);
    return { age, stage, path: "work", education: "junior_high", failedUniversity: false };
  }
  if (age < s.decisionAge) {
    return {
      age,
      stage: "high_school",
      path: prev.path,
      education: "none",
      failedUniversity: false,
    };
  }

  let path = prev.path;
  let failedUniversity = false;
  if (path === "undecided") {
    // 進路の節目が出ていない（シミュレーションが18歳より後から始まった、など）ときは就職とする
    const career = firedEvent(events, LIFE_EVENT_IDS.careerPath);
    if (career?.appliedOption === "university") {
      // 始まりの年より前の進学は、実際に進んだ人の割合で決めたので、合格の判定はしない
      const passed =
        year < playFromYearOf(ctx.initial) ||
        outcomeChance(
          ctx,
          year,
          LIFE_EVENT_IDS.careerPath,
          universityPassProbability(prev.abilities.study),
        );
      path = passed ? "university" : "work";
      failedUniversity = !passed;
    } else {
      path = "work";
    }
  }

  const graduationAge = s.decisionAge + s.universityYears;
  if (path === "university" && age < graduationAge) {
    return { age, stage: "university", path, education: "none", failedUniversity };
  }
  const education: EducationLevel = path === "university" ? "university" : "high_school";
  if (age >= s.retirementAge) {
    return { age, stage: "retired", path, education, failedUniversity };
  }
  return { age, stage: lostJob ? "unemployed" : "working", path, education, failedUniversity };
}
