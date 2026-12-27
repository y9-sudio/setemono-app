import type {
  BranchPoint,
  CrossSectionTable,
  EventCard,
  IndicatorSeries,
  InfluenceLimits,
  InitialConditions,
  InstitutionRuleTable,
  MortalityTable,
  PlaceSeriesTable,
  ProjectionSeries,
  ScenarioDefinition,
  SpilloverRule,
} from "@toki/schema";
import type { GameState } from "./state";

/**
 * 人生の節目（割り込みイベント）の発生規則。
 * probability は状態から決定論的に計算すること（乱数はエンジンが用途別の系列から引く）。
 * state は前の年を処理し終えた状態に、その年の手順1〜3（世界・国・地域の更新）を加えたもの。
 */
export interface LifeEventRule {
  readonly id: string;
  /** その年に発生する確率（0〜1） */
  probability(state: GameState, year: number, ctx: SimulationContext): number;
  /** 選べる選択肢のID（省略時は選択肢なし） */
  readonly optionIds?: readonly string[];
  /** 選択の履歴に回答がないときに使う選択肢（optionIds のどれか） */
  defaultOption?(state: GameState, year: number, ctx: SimulationContext): string;
}

/** シミュレーションに読み込むデータ一式。 */
export interface WorldData {
  /** データの版。セーブデータの dataVersion と照合する */
  readonly version: string;
  readonly eventCards: readonly EventCard[];
  /** 指標の時系列（世界・国・地域）。省略時は空 */
  readonly indicators?: readonly IndicatorSeries[];
  /** 年度別の制度（税・社会保険など）。省略時は空（その計算は「制度データなし」になる） */
  readonly rules?: readonly InstitutionRuleTable[];
  /** 断面の表（年齢・学歴別の年収など）。省略時は空 */
  readonly tables?: readonly CrossSectionTable[];
  /** 場所ごとの時系列の表（市区町村の地価・都道府県の建築単価など。P5）。省略時は空 */
  readonly placeTables?: readonly PlaceSeriesTable[];
  /** 公式の将来推計（人口など。P7）。省略時は空（未来の人口は値なし） */
  readonly projections?: readonly ProjectionSeries[];
  /** 未来シナリオ（楽観・標準・悲観。P7）。省略時は未来の国の経済を計算しない */
  readonly scenarios?: readonly ScenarioDefinition[];
  /** 改変世界モードの分岐点（P7）。省略時は空 */
  readonly branchPoints?: readonly BranchPoint[];
  /** アメリカ → 日本の波及ルール（P2 で検証、P7 で計算に使う）。省略時は空 */
  readonly spilloverRules?: readonly SpilloverRule[];
  /** 主人公が街を動かせる範囲の上限（D8）。舞台のデータがなければ、街は動かない */
  readonly influenceLimits?: readonly InfluenceLimits[];
  /** 年齢別の死亡率（主人公の寿命の判定）。省略時は寿命の判定をしない */
  readonly mortality?: readonly MortalityTable[];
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
