import type { SimulationContext } from "../core/context";
import type { GameState } from "../core/state";

/** 実際の多数派との比較（D7 ③）。 */
export interface MajorityComparison {
  /** 比べる項目（例："持ち家率"） */
  readonly metric: string;
  readonly unit: string;
  readonly protagonist: number;
  readonly majority: number;
}

/**
 * 手順7（前半）：多数派との比較の値を計算する。
 *
 * P0 では何も比べない。P4 で実装する。
 */
export function compareWithMajority(
  _state: GameState,
  _year: number,
  _ctx: SimulationContext,
): readonly MajorityComparison[] {
  return [];
}
