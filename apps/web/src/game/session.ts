import {
  createSaveData,
  ENGINE_VERSION,
  isReproducible,
  type GameState,
  type SimulationInput,
  type YearRecord,
} from "@toki/engine";
import {
  FUTURE_SCENARIO_LABELS_JA,
  type InitialConditions,
  type SaveSlot,
  type TurnChoice,
} from "@toki/schema";
import { homePlaceName } from "./homePlaces";

/**
 * 遊んでいるゲーム（初期条件＋シード＋選択の履歴）と、セーブ・分岐の扱い（P7）。
 * セーブは状態ではなく履歴で持つので、読み込むたびにエンジンで計算し直す（CLAUDE.md 5.5）。
 */
export type Session = SimulationInput;

export const MODE_LABELS_JA = {
  historical: "史実モード",
  counterfactual: "改変世界モード",
} as const;

/** 画面に出す、ゲームの設定の短い説明。 */
export function describeSession(initial: InitialConditions): string {
  const parts = [
    MODE_LABELS_JA[initial.mode],
    `未来は${FUTURE_SCENARIO_LABELS_JA[initial.futureScenario]}シナリオ`,
    homePlaceName(initial.homePlace),
    `${String(initial.birthYear)}年生まれ`,
  ];
  if (initial.playFromYear !== undefined) parts.push(`${String(initial.playFromYear)}年から選ぶ`);
  if (
    (initial.world?.spillover ?? []).length > 0 ||
    initial.world?.overseasStrength !== undefined
  ) {
    parts.push("架空波及あり");
  }
  return parts.join("・");
}

/**
 * 「ここで分岐」：year より前の年の選択はそのまま残し、year から先の年は資源の配分だけを残す
 * （節目への回答とズームインの決定は、分岐した世界では選べなくなりうるので消す）。
 */
export function branchChoices(choices: readonly TurnChoice[], year: number): TurnChoice[] {
  return choices.flatMap((choice) => {
    if (choice.year < year) return [choice];
    return choice.allocation === undefined
      ? []
      : [{ year: choice.year, allocation: choice.allocation }];
  });
}

/** 2つの計算で、主人公・街・国の状態が最初に違った年（同じなら null）。 */
export function firstDivergenceYear(
  a: readonly YearRecord[],
  b: readonly YearRecord[],
): number | null {
  const byYear = new Map(b.map((record) => [record.year, record.state]));
  for (const record of a) {
    const other = byYear.get(record.year);
    if (other === undefined || !sameState(record.state, other)) return record.year;
  }
  return null;
}

function sameState(a: GameState, b: GameState): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** 新しいセーブの枠。id と日時は呼ぶ側が渡す（テストで同じ結果にするため）。 */
export function newSlot(
  session: Session,
  options: {
    readonly id: string;
    readonly name: string;
    readonly savedAt: string;
    readonly dataVersion: string;
    readonly parent?: { readonly id: string; readonly branchYear: number };
  },
): SaveSlot {
  return {
    id: options.id,
    name: options.name,
    savedAt: options.savedAt,
    ...(options.parent === undefined
      ? {}
      : { parentId: options.parent.id, branchYear: options.parent.branchYear }),
    save: createSaveData(session, options.dataVersion),
  };
}

/** セーブの枠が、いまのエンジン・データで計算し直せるか（違えば理由）。 */
export function slotCompatibility(slot: SaveSlot, dataVersion: string): string | null {
  if (!isReproducible(slot.save)) {
    return `エンジンの版が違います（セーブ ${slot.save.engineVersion}、いま ${ENGINE_VERSION}）`;
  }
  if (slot.save.dataVersion !== dataVersion) {
    return `データの版が違います（セーブ ${slot.save.dataVersion}、いま ${dataVersion}）`;
  }
  return null;
}

/** セーブの枠から、遊ぶゲームを作る。 */
export function sessionOf(slot: SaveSlot): Session {
  return { initial: slot.save.initial, seed: slot.save.seed, choices: slot.save.choices };
}
