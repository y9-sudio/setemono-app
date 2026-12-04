import type { EventCard, IndicatorSeries, InitialConditions } from "@toki/schema";
import type { GameState } from "./state";

/**
 * 人生の節目（割り込みイベント）の発生規則。P4 で中身を足す。
 * probability は状態から決定論的に計算すること（乱数はエンジンが用途別の系列から引く）。
 */
export interface LifeEventRule {
  readonly id: string;
  /** その年に発生する確率（0〜1） */
  probability(state: GameState, year: number): number;
}

/** シミュレーションに読み込むデータ一式。 */
export interface WorldData {
  /** データの版。セーブデータの dataVersion と照合する */
  readonly version: string;
  readonly eventCards: readonly EventCard[];
  /** 指標の時系列（世界・国・地域）。省略時は空 */
  readonly indicators?: readonly IndicatorSeries[];
}

/** 1回のシミュレーションを通して変わらない条件。 */
export interface SimulationContext {
  readonly initial: InitialConditions;
  readonly seed: number;
  readonly data: WorldData;
  readonly lifeEventRules: readonly LifeEventRule[];
}

/** 入力（初期条件・選択の履歴・データ）が食い違っていて計算を続けられないときの例外。 */
export class SimulationInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SimulationInputError";
  }
}
