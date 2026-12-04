/**
 * 任意の AI 機能（自由入力の行動判定・語り）などを、あとから差し込むための口（D10）。
 * MVP では空。差し込むものは次を守る。
 * - プラグインがなくても必ず遊べる（遊ぶときに AI を必須にしない）
 * - 歴史的事実を作り出さない（事実カード・指標・制度を追加・変更しない）
 * - 決定論を壊さない（結果は選択の履歴として記録し、再計算で同じ結果になるようにする）
 */
export interface EnginePlugin {
  readonly id: string;
}

export const NO_PLUGINS: readonly EnginePlugin[] = [];
