/**
 * 決定論テスト（CLAUDE.md ルール3）。
 * 同じ初期条件・同じシード・同じ選択の履歴なら、全年の状態が完全に一致すること。
 *
 * あわせて「このテストが差を見逃さないこと」も確かめる（シードや選択を変えたら結果が変わる）。
 * そうでないと、何も計算しないエンジンでも一致テストは通ってしまう。
 */
import {
  createSaveData,
  runSimulation,
  simulateFromSave,
  type SimulationInput,
  type YearRecord,
} from "@toki/engine";
import { SaveDataSchema } from "@toki/schema";
import { describe, expect, it } from "vitest";
import {
  fixtureData,
  fixtureInput,
  fixtureLifeEventRules,
  withChoiceChangedAt1992,
} from "./fixtures";

const options = { lifeEventRules: fixtureLifeEventRules };

function run(input: SimulationInput = fixtureInput): YearRecord[] {
  return runSimulation(input, fixtureData, options);
}

/** オブジェクトを中まで凍結する（エンジンが入力を書き換えたら例外になる）。 */
function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

function lifeEventYears(records: readonly YearRecord[]): number[] {
  return records
    .filter((record) => record.log.events.some((event) => event.origin === "life"))
    .map((record) => record.year);
}

describe("決定論", () => {
  it("同じ初期条件・シード・選択の履歴で2回走らせると、全年の状態とログが完全に一致する", () => {
    const first = run();
    const second = run();

    expect(first).toHaveLength(2060 - 1960 + 1);
    expect(second).toStrictEqual(first);
    // 書き出したときにも1バイトも違わないこと（セーブ・比較画面での使い方を想定）
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));

    // テストが乱数・割り込みイベント・選択の経路を実際に通っていること
    expect(lifeEventYears(first).length).toBeGreaterThan(0);
    expect(first.find((r) => r.year === 1995)?.log.events).toContainEqual({
      id: "test-1995-fixture-event",
      origin: "history",
      response: "stay",
      appliedOption: "stay",
    });
    expect(first.filter((r) => r.log.allocationSource === "player")).toHaveLength(4);
  });

  it("別の入力で走らせたあとでも結果は変わらない（隠れた共有状態がない）", () => {
    const before = run();
    run({ ...fixtureInput, seed: 1 });
    run(withChoiceChangedAt1992(fixtureInput));
    expect(run()).toStrictEqual(before);
  });

  it("エンジンは入力（初期条件・選択の履歴・データ）を書き換えない", () => {
    const frozenInput = deepFreeze(structuredClone(fixtureInput));
    const frozenData = deepFreeze(structuredClone(fixtureData));
    expect(runSimulation(frozenInput, frozenData, options)).toStrictEqual(run());
  });

  it("セーブデータ（JSON）に書き出して読み直しても、全年が同じに再現できる", () => {
    const original = run();
    const json = JSON.stringify(createSaveData(fixtureInput, fixtureData.version));
    const save = SaveDataSchema.parse(JSON.parse(json));
    expect(simulateFromSave(save, fixtureData, options)).toStrictEqual(original);
  });
});

describe("決定論テストの感度（差があれば検出できること）", () => {
  it("シードを変えると結果が変わる", () => {
    const other = run({ ...fixtureInput, seed: fixtureInput.seed + 1 });
    expect(other).not.toStrictEqual(run());
  });

  it("選択の履歴を変えると結果が変わる", () => {
    expect(run(withChoiceChangedAt1992(fixtureInput))).not.toStrictEqual(run());
  });

  it("選択を変えても、その年より前の結果は変わらない", () => {
    const base = run();
    const changed = run(withChoiceChangedAt1992(fixtureInput));
    const before1992 = (records: YearRecord[]) => records.filter((r) => r.year < 1992);
    expect(before1992(changed)).toStrictEqual(before1992(base));
  });

  it("確率が同じ規則の乱数は、ほかの選択を変えてもずれない（分岐比較のノイズを防ぐ）", () => {
    const yearsOfA = (records: YearRecord[]) =>
      records
        .filter((r) => r.log.events.some((event) => event.id === "test-life-a"))
        .map((r) => r.year);
    expect(yearsOfA(run(withChoiceChangedAt1992(fixtureInput)))).toStrictEqual(yearsOfA(run()));
  });
});
