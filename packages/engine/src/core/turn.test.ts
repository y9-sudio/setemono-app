import { describe, expect, it } from "vitest";
import { testAllocation, testCard, testContext, testInitial } from "../test-helpers";
import { SimulationInputError } from "./context";
import {
  createSaveData,
  ENGINE_VERSION,
  isReproducible,
  runSimulation,
  SaveCompatibilityError,
  simulateFromSave,
} from "./simulation";
import { createInitialState } from "./state";
import { runTurn } from "./turn";

const withChoices = {
  prompt: "どうする？",
  options: [
    { id: "stay", label: "残る" },
    { id: "move", label: "引っ越す" },
  ],
};

describe("runTurn", () => {
  it("前の年の翌年を処理し、前の状態は書き換えない", () => {
    const ctx = testContext();
    const before = createInitialState(ctx.initial);
    const snapshot = JSON.stringify(before);
    const { state, log } = runTurn(before, ctx, undefined);
    expect(state.year).toBe(1960);
    expect(log).toStrictEqual({
      year: 1960,
      events: [],
      allocation: null,
      allocationSource: "none",
      comparisons: [],
    });
    expect(JSON.stringify(before)).toBe(snapshot);
  });

  it("その年の事実カードを割り込みイベントとして出し、回答を結びつける", () => {
    const ctx = testContext({
      data: { version: "test", eventCards: [testCard({ choices: withChoices })] },
    });
    const prev = { ...createInitialState(ctx.initial), year: 1994 };
    const choice = { year: 1995, eventResponses: [{ eventId: "test-event", optionId: "move" }] };
    expect(runTurn(prev, ctx, choice).log.events).toStrictEqual([
      { id: "test-event", origin: "history", response: "move", appliedOption: "move" },
    ]);
  });

  it("status が todo のカードと、史実モードでの改変世界のカードは出さない", () => {
    const ctx = testContext({
      data: {
        version: "test",
        eventCards: [
          testCard({ id: "todo-card", status: "todo" }),
          testCard({ id: "cf-card", kind: "counterfactual", sources: [] }),
        ],
      },
    });
    const prev = { ...createInitialState(ctx.initial), year: 1994 };
    expect(runTurn(prev, ctx, undefined).log.events).toStrictEqual([]);
  });

  it("起きていないイベントへの回答・存在しない選択肢は例外にする", () => {
    const ctx = testContext({
      data: { version: "test", eventCards: [testCard({ choices: withChoices })] },
    });
    const prev = { ...createInitialState(ctx.initial), year: 1994 };
    const unknownEvent = { year: 1995, eventResponses: [{ eventId: "other", optionId: "stay" }] };
    const unknownOption = {
      year: 1995,
      eventResponses: [{ eventId: "test-event", optionId: "fly" }],
    };
    expect(() => runTurn(prev, ctx, unknownEvent)).toThrow(SimulationInputError);
    expect(() => runTurn(prev, ctx, unknownOption)).toThrow(SimulationInputError);
  });

  it("生まれる前の年の資源配分は例外にする", () => {
    const ctx = testContext();
    const prev = createInitialState(ctx.initial);
    expect(() => runTurn(prev, ctx, { year: 1960, allocation: testAllocation() })).toThrow(
      SimulationInputError,
    );
  });

  it("人生の節目の確率が 0〜1 の範囲外なら例外にする", () => {
    const ctx = testContext({ lifeEventRules: [{ id: "broken", probability: () => 1.5 }] });
    expect(() => runTurn(createInitialState(ctx.initial), ctx, undefined)).toThrow(
      SimulationInputError,
    );
  });
});

describe("runSimulation", () => {
  it("startYear〜endYear の全年を記録する", () => {
    const records = runSimulation(
      { initial: testInitial(), seed: 1, choices: [] },
      { version: "test", eventCards: [] },
    );
    expect(records).toHaveLength(101);
    expect(records[0]?.year).toBe(1960);
    expect(records.at(-1)?.state.year).toBe(2060);
  });

  it("期間外・重複した選択、重複したカードIDは例外にする", () => {
    const data = { version: "test", eventCards: [] };
    const allocation = testAllocation();
    const outOfRange = { initial: testInitial(), seed: 1, choices: [{ year: 2061, allocation }] };
    const duplicated = {
      initial: testInitial(),
      seed: 1,
      choices: [
        { year: 1990, allocation },
        { year: 1990, allocation },
      ],
    };
    expect(() => runSimulation(outOfRange, data)).toThrow(SimulationInputError);
    expect(() => runSimulation(duplicated, data)).toThrow(SimulationInputError);
    const twoCards = { version: "test", eventCards: [testCard(), testCard()] };
    expect(() => runSimulation({ initial: testInitial(), seed: 1, choices: [] }, twoCards)).toThrow(
      SimulationInputError,
    );
  });

  it("同じIDの指標の時系列が2つあると例外にする", () => {
    const series = {
      id: "jp.test_a",
      place: "JP",
      title: "テスト用の指標",
      unit: "テスト単位",
      period: "calendar_year" as const,
      aggregation: "annual_average" as const,
      priceBasis: { kind: "not_applicable" as const },
      points: [{ year: 1960, value: 1, kind: "fact" as const }],
      sources: [{ sourceId: "test-source", accessedOn: "2026-12-04" }],
    };
    const data = { version: "test", eventCards: [], indicators: [series, series] };
    expect(() => runSimulation({ initial: testInitial(), seed: 1, choices: [] }, data)).toThrow(
      SimulationInputError,
    );
  });

  it("セーブデータのエンジン版・データ版が合わなければ再計算しない", () => {
    const input = { initial: testInitial(), seed: 1, choices: [] };
    const data = { version: "test", eventCards: [] };
    const save = createSaveData(input, "test");
    expect(save.engineVersion).toBe(ENGINE_VERSION);
    expect(() => simulateFromSave({ ...save, engineVersion: "9.9.9" }, data)).toThrow(
      SaveCompatibilityError,
    );
    // 0.7.0 は、史実モードなら同じ結果になるので読める（P20）
    const old = { ...save, engineVersion: "0.7.0" };
    expect(simulateFromSave(old, data)).toStrictEqual(simulateFromSave(save, data));
    expect(isReproducible({ ...old, initial: { ...old.initial, mode: "counterfactual" } })).toBe(
      false,
    );
    expect(() => simulateFromSave(save, { ...data, version: "other" })).toThrow(
      SaveCompatibilityError,
    );
  });
});
