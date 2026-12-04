import type { Allocation, DataKind, InitialConditions } from "@toki/schema";

/**
 * 指標の1年分の値。単位は指標の定義（IndicatorSeries.unit）に従う。
 * kind で史実・予測・改変などを区別する（ルール2）。
 */
export interface IndicatorValue {
  readonly value: number;
  readonly kind: DataKind;
}

/** 指標の値（指標ID → 値）。その年に値のない指標は入れない（推測で埋めない。ルール1）。 */
export type IndicatorValues = Readonly<Record<string, IndicatorValue>>;

/** 世界・国の層の状態。 */
export interface LayerState {
  readonly indicators: IndicatorValues;
}

/** 地域・街区の状態。 */
export interface RegionState extends LayerState {
  readonly place: string;
  /** 史実からのずれ度（D8）。主人公の影響で史実から離れた分。P0 では常に 0 */
  readonly deviation: number;
}

/** 主人公の状態（P4 で収入・資産・健康・家族・立場・影響力を足す）。 */
export interface ProtagonistState {
  readonly birthYear: number;
  /** その年に実際に使った資源配分。null は「何もしない（既定の行動）」またはまだ生まれていない */
  readonly allocation: Allocation | null;
}

/**
 * ゲームの状態。year は「最後に処理し終えた年」。
 * 状態は変更せず、毎年あたらしいオブジェクトを作る（参照の共有はよいが、書き換えはしない）。
 * JSON にそのまま書き出せる値だけを持つ。
 */
export interface GameState {
  readonly year: number;
  readonly world: LayerState;
  readonly countries: Readonly<{ JP: LayerState; US: LayerState }>;
  readonly region: RegionState;
  readonly protagonist: ProtagonistState;
}

/** シミュレーション開始前の状態（year = startYear - 1）。 */
export function createInitialState(initial: InitialConditions): GameState {
  return {
    year: initial.startYear - 1,
    world: { indicators: {} },
    countries: { JP: { indicators: {} }, US: { indicators: {} } },
    region: { place: initial.homePlace, indicators: {}, deviation: 0 },
    protagonist: { birthYear: initial.birthYear, allocation: null },
  };
}

/** その年に主人公が生まれているか（生まれた年を含む）。 */
export function isBorn(state: GameState, year: number): boolean {
  return year >= state.protagonist.birthYear;
}
