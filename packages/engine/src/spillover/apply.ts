import type { SimulationContext } from "../core/context";
import type { GameState } from "../core/state";

/**
 * 手順2：アメリカ → 日本の波及ルールを適用する（D11）。
 * 検証済み（verified）のルールだけを有効にする。
 *
 * P0 では何もしない。P2 で実装する。
 */
export function applySpillover(
  state: GameState,
  _year: number,
  _ctx: SimulationContext,
): GameState {
  return state;
}
