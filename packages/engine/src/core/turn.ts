import type { Allocation, TurnChoice } from "@toki/schema";
import { compareWithMajority, type MajorityComparison } from "../life/majority";
import { takeYearTurn } from "../life/turn";
import { updateProtagonist } from "../life/update";
import { updateWorldAndCountries } from "../macro/update";
import { updateRegion } from "../region/update";
import { applySpillover } from "../spillover/apply";
import { SimulationInputError, type SimulationContext } from "./context";
import { resolveInterrupts, type FiredEvent } from "./interrupts";
import type { GameState } from "./state";

/** 年次ログ（手順7で記録する）。 */
export interface YearLog {
  readonly year: number;
  readonly events: readonly FiredEvent[];
  /** その年の資源配分。null は「何もしない（既定の行動）」 */
  readonly allocation: Allocation | null;
  readonly comparisons: readonly MajorityComparison[];
}

export interface TurnResult {
  readonly state: GameState;
  readonly log: YearLog;
}

/**
 * 1年ターンを進める（CLAUDE.md 6章の7手順）。previous.year の翌年を処理する。
 * previous は書き換えず、あたらしい状態を返す。
 */
export function runTurn(
  previous: GameState,
  ctx: SimulationContext,
  choice: TurnChoice | undefined,
): TurnResult {
  const year = previous.year + 1;
  if (choice !== undefined && choice.year !== year) {
    throw new SimulationInputError(`${year}年のターンに ${choice.year}年の選択が渡されました`);
  }

  // 1. 世界・国レベルの更新
  let state = updateWorldAndCountries(previous, year, ctx);
  // 2. アメリカ → 日本の波及
  state = applySpillover(state, year, ctx);
  // 3. 地域・街区の更新
  state = updateRegion(state, year, ctx);
  // 4. 割り込みイベントの判定
  const events = resolveInterrupts(state, year, ctx, choice);
  // 5. 主人公の年ターン（資源配分）
  const allocation = takeYearTurn(state, year, choice);
  // 6. 主人公の状態を更新
  state = { ...updateProtagonist(state, year, allocation, events), year };
  // 7. 多数派との比較を計算し、年次ログに記録
  const comparisons = compareWithMajority(state, year, ctx);

  return { state, log: { year, events, allocation, comparisons } };
}
