import type { SimulationContext } from "../core/context";
import type { GameState } from "../core/state";

/**
 * 手順1：世界・国レベルの更新。
 * - 史実モード：データの値を読む（過去の世界・国レベルは固定。D8）
 * - 改変世界モードで分岐後：マクロモデルで計算する（D12）
 *
 * P0 では何もしない。P2 で実装する。
 */
export function updateWorldAndCountries(
  state: GameState,
  _year: number,
  _ctx: SimulationContext,
): GameState {
  return state;
}
