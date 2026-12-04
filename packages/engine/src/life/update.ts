import type { Allocation } from "@toki/schema";
import type { FiredEvent } from "../core/interrupts";
import type { GameState } from "../core/state";

/**
 * 手順6：主人公の状態を更新する（収入、資産、健康、家族、立場、影響力）。
 *
 * P0 では、その年の配分を記録するだけ。P4 で実装する。
 */
export function updateProtagonist(
  state: GameState,
  _year: number,
  allocation: Allocation | null,
  _events: readonly FiredEvent[],
): GameState {
  return { ...state, protagonist: { ...state.protagonist, allocation } };
}
