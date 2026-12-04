import type { SimulationContext } from "../core/context";
import type { GameState } from "../core/state";

/**
 * 手順3：地域・街区の更新。史実データ＋主人公の影響（ずれ度として記録。D8）。
 *
 * P0 では何もしない。P3 で実装する。
 */
export function updateRegion(state: GameState, _year: number, _ctx: SimulationContext): GameState {
  return state;
}
