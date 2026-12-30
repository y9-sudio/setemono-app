import type { InitialConditions, SaveData, TurnChoice } from "@toki/schema";
import {
  SimulationInputError,
  type LifeEventRule,
  type SimulationContext,
  type WorldData,
} from "./context";
import { LIFE_EVENT_RULES } from "../life/events";
import { playFromYearOf } from "../life/schools";
import { createInitialState, type GameState } from "./state";
import { runTurn, type YearLog } from "./turn";

/**
 * エンジンの版。計算結果が変わる変更をしたら上げる。
 * セーブデータに記録し、読み込み時に照合する。
 */
export const ENGINE_VERSION = "0.8.0";

/**
 * 前の版で、史実モードなら今の版と同じ結果になるもの。0.8.0（P20）で変わったのは、改変世界モードの計算
 * （中国・韓国・ドイツの出来事が日本に届くようになった）だけ。
 */
const SAME_IN_HISTORICAL_MODE: readonly string[] = ["0.7.0"];

/** そのセーブデータを、今のエンジンで計算し直しても同じ結果になるか。 */
export function isReproducible(save: Pick<SaveData, "engineVersion" | "initial">): boolean {
  return (
    save.engineVersion === ENGINE_VERSION ||
    (save.initial.mode === "historical" && SAME_IN_HISTORICAL_MODE.includes(save.engineVersion))
  );
}

export interface SimulationInput {
  readonly initial: InitialConditions;
  readonly seed: number;
  readonly choices: readonly TurnChoice[];
}

export interface SimulationOptions {
  /** 人生の節目の規則（既定は人生モデルの標準の規則 LIFE_EVENT_RULES） */
  readonly lifeEventRules?: readonly LifeEventRule[];
}

/** ある年の年ターンを終えた時点の記録。 */
export interface YearRecord {
  readonly year: number;
  readonly state: GameState;
  readonly log: YearLog;
}

function assertUniqueIds(items: readonly { readonly id: string }[], label: string): void {
  const seen = new Set<string>();
  for (const { id } of items) {
    if (seen.has(id)) throw new SimulationInputError(`${label}のIDが重複しています: ${id}`);
    seen.add(id);
  }
}

function indexChoicesByYear(input: SimulationInput): ReadonlyMap<number, TurnChoice> {
  const { startYear, endYear } = input.initial;
  const byYear = new Map<number, TurnChoice>();
  for (const choice of input.choices) {
    if (choice.year < startYear || choice.year > endYear) {
      throw new SimulationInputError(
        `${choice.year}年の選択はシミュレーションの期間（${startYear}〜${endYear}年）外です`,
      );
    }
    if (choice.year < playFromYearOf(input.initial)) {
      throw new SimulationInputError(
        `${choice.year}年は始まりの年（${playFromYearOf(input.initial)}年）より前なので、選択できません`,
      );
    }
    if (byYear.has(choice.year)) {
      throw new SimulationInputError(`${choice.year}年の選択が重複しています`);
    }
    byYear.set(choice.year, choice);
  }
  return byYear;
}

/**
 * 初期条件・シード・選択の履歴から、startYear〜endYear の全年を計算する。
 * 同じ入力なら必ず同じ結果を返す（ルール3）。
 */
export function runSimulation(
  input: SimulationInput,
  data: WorldData,
  options: SimulationOptions = {},
): YearRecord[] {
  const lifeEventRules = options.lifeEventRules ?? LIFE_EVENT_RULES;
  assertUniqueIds(data.eventCards, "事実カード");
  assertUniqueIds(data.indicators ?? [], "指標の時系列");
  assertUniqueIds(lifeEventRules, "人生の節目の規則");
  assertUniqueIds(data.rules ?? [], "制度");
  assertUniqueIds(data.tables ?? [], "断面の表");
  const choicesByYear = indexChoicesByYear(input);
  const ctx: SimulationContext = { initial: input.initial, seed: input.seed, data, lifeEventRules };

  const records: YearRecord[] = [];
  let state = createInitialState(input.initial);
  for (let year = input.initial.startYear; year <= input.initial.endYear; year += 1) {
    const result = runTurn(state, ctx, choicesByYear.get(year));
    records.push({ year, state: result.state, log: result.log });
    state = result.state;
  }
  return records;
}

/** セーブデータの版がエンジン・データと合わないときの例外。 */
export class SaveCompatibilityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SaveCompatibilityError";
  }
}

/** 初期条件＋シード＋選択の履歴をセーブデータにする（CLAUDE.md 5.5）。 */
export function createSaveData(input: SimulationInput, dataVersion: string): SaveData {
  return {
    schemaVersion: 1,
    engineVersion: ENGINE_VERSION,
    dataVersion,
    initial: input.initial,
    seed: input.seed,
    choices: [...input.choices],
  };
}

/**
 * セーブデータから全年を再計算する。
 * エンジンやデータの版が違うと結果が変わりうるので、黙って計算せず例外にする。
 */
export function simulateFromSave(
  save: SaveData,
  data: WorldData,
  options: SimulationOptions = {},
): YearRecord[] {
  if (!isReproducible(save)) {
    throw new SaveCompatibilityError(
      `セーブデータのエンジン版 ${save.engineVersion} が現在の版 ${ENGINE_VERSION} と違います`,
    );
  }
  if (save.dataVersion !== data.version) {
    throw new SaveCompatibilityError(
      `セーブデータのデータ版 ${save.dataVersion} が読み込んだデータの版 ${data.version} と違います`,
    );
  }
  return runSimulation(save, data, options);
}
