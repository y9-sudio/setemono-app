import { runSimulation, type YearRecord } from "@toki/engine";
import { MVP_LIMITS, type InitialConditions } from "@toki/schema";

/** エンジン接続確認用の初期条件（宝塚市・1980年生まれ・何もしない）。 */
const BASELINE_INITIAL: InitialConditions = {
  mode: "historical",
  futureScenario: "standard",
  birthYear: 1980,
  homePlace: "JP-28214",
  startYear: MVP_LIMITS.startYear,
  endYear: MVP_LIMITS.endYearMax,
};

/** 何もしないベースラインを全年走らせる（P0 ではデータが空なので、ターンが回ることだけを確かめる）。 */
export function runBaseline(): YearRecord[] {
  return runSimulation(
    { initial: BASELINE_INITIAL, seed: 1, choices: [] },
    { version: "empty", eventCards: [] },
  );
}
