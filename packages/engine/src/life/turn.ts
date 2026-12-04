import type { Allocation, TurnChoice } from "@toki/schema";
import { SimulationInputError } from "../core/context";
import { isBorn, type GameState } from "../core/state";

/**
 * 手順5：主人公の年ターン。資源（時間・お金・体力）を7分類に配分する（D5・D6）。
 * 選択の記録がない年は「何もしない（既定の行動）」として null を返す。
 *
 * P0 では枠だけ。既定の行動の中身は P4、ズームイン画面への移行は P5 で実装する。
 */
export function takeYearTurn(
  state: GameState,
  year: number,
  choice: TurnChoice | undefined,
): Allocation | null {
  const allocation = choice?.allocation ?? null;
  if (allocation !== null && !isBorn(state, year)) {
    throw new SimulationInputError(`${year}年は主人公が生まれる前なので、資源を配分できません`);
  }
  return allocation;
}
