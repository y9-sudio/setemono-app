import type { Allocation, TurnChoice } from "@toki/schema";
import { SimulationInputError, type SimulationContext } from "../core/context";
import type { GameState } from "../core/state";
import type { LifeCourse } from "./course";
import { DEFAULT_ALLOCATIONS, LIFE_PARAMS } from "./params";
import { canTakeTownAction } from "../region/influence";
import type { LifeStage } from "./types";

/** その年の配分がどこから来たか。player：選択の履歴 / default：既定の配分 / none：配分しない年 */
export type AllocationSource = "player" | "default" | "none";

export interface YearAllocation {
  readonly allocation: Allocation | null;
  readonly source: AllocationSource;
}

/** 段階ごとの既定の配分。配分しない段階（生まれる前・子ども・亡くなった後）は null。 */
export function defaultAllocation(stage: LifeStage): Allocation | null {
  switch (stage) {
    case "unborn":
    case "child":
    case "deceased":
      return null;
    case "high_school":
    case "university":
      return DEFAULT_ALLOCATIONS.student;
    case "working":
      return DEFAULT_ALLOCATIONS.working;
    case "unemployed":
      return DEFAULT_ALLOCATIONS.unemployed;
    case "retired":
      return DEFAULT_ALLOCATIONS.retired;
  }
}

/**
 * 手順5：主人公の年ターン。資源（時間・お金・体力）を7分類に配分する（D5・D6）。
 * 選択の記録がない年は、その段階の既定の配分を使う。資源を配分できるのは15歳から。
 * ズームイン（住宅購入・就職）の選択は、その段階で選べるものかをここで確かめる（P5）。
 */
export function takeYearTurn(
  state: GameState,
  year: number,
  choice: TurnChoice | undefined,
  course: LifeCourse,
  ctx: SimulationContext,
): YearAllocation {
  if (course.stage === "deceased") {
    // 配分は、前の年の選択を変えて寿命が延びたり縮んだりしても残しておけるように、使わないだけにする
    const { year: _year, allocation: _allocation, ...decisions } = choice ?? { year };
    if (Object.values(decisions).some((value) => value !== undefined)) {
      throw new SimulationInputError(
        `主人公は${state.protagonist.deathYear}年に亡くなっているので、${year}年の選択はできません`,
      );
    }
    return { allocation: null, source: "none" };
  }
  const allocation = choice?.allocation;
  const age = year - state.protagonist.birthYear;
  if (allocation !== undefined && age < LIFE_PARAMS.stages.allocationAge) {
    throw new SimulationInputError(
      age < 0
        ? `${year}年は主人公が生まれる前なので、資源を配分できません`
        : `${year}年の主人公は${age}歳で、資源を配分できるのは${LIFE_PARAMS.stages.allocationAge}歳からです`,
    );
  }
  validateZoomIn(year, choice, course);
  const townAction = choice?.townAction;
  if (
    townAction !== undefined &&
    (age < LIFE_PARAMS.stages.allocationAge ||
      !canTakeTownAction(state.protagonist, townAction, ctx.initial.homePlace))
  ) {
    throw new SimulationInputError(
      `${year}年の主人公の立場では、街への働きかけ ${townAction} は選べません`,
    );
  }
  if (allocation !== undefined) return { allocation, source: "player" };
  const fallback = defaultAllocation(course.stage);
  return fallback === null
    ? { allocation: null, source: "none" }
    : { allocation: fallback, source: "default" };
}

/**
 * ズームインの選択を、その年の段階で選べるか確かめる。
 * 住宅購入は働いている年だけ。就職の応募は働いている年と失業中の年だけ。
 */
function validateZoomIn(year: number, choice: TurnChoice | undefined, course: LifeCourse): void {
  if (choice?.housePurchase !== undefined && course.stage !== "working") {
    throw new SimulationInputError(
      `${year}年の主人公は働いていないので、住宅購入のズームインは選べません`,
    );
  }
  if (
    choice?.jobApplication !== undefined &&
    course.stage !== "working" &&
    course.stage !== "unemployed"
  ) {
    throw new SimulationInputError(
      `${year}年の主人公は働く段階ではないので、就職の応募は選べません`,
    );
  }
}
