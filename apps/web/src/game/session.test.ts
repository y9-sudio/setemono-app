import { runSimulation } from "@toki/engine";
import { SaveSlotSchema, type InitialConditions, type TurnChoice } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { loadWorldData } from "../data/worldData";
import {
  branchChoices,
  describeSession,
  firstDivergenceYear,
  newSlot,
  sessionOf,
  slotCompatibility,
} from "./session";

const WORLD = await loadWorldData(["JP-28214"]);
const initial: InitialConditions = {
  mode: "historical",
  futureScenario: "standard",
  birthYear: 1980,
  homePlace: "JP-28214",
  startYear: 1960,
  endYear: 2100,
};
const allocation = {
  time: { housing: 10, learning: 20, work: 40, family: 10, finance: 5, health: 10, community: 5 },
  money: { housing: 20, learning: 10, work: 10, family: 20, finance: 20, health: 15, community: 5 },
  stamina: { housing: 5, learning: 20, work: 45, family: 10, finance: 0, health: 15, community: 5 },
};

describe("ここで分岐", () => {
  const choices: TurnChoice[] = [
    { year: 1998, allocation },
    { year: 2005, allocation, eventResponses: [{ eventId: "x-2005", optionId: "stay" }] },
    { year: 2010, eventResponses: [{ eventId: "x-2010", optionId: "stay" }] },
  ];

  it("分岐の年より前はそのまま、分岐の年から先は資源の配分だけ残す", () => {
    expect(branchChoices(choices, 2005)).toStrictEqual([
      { year: 1998, allocation },
      { year: 2005, allocation },
    ]);
    expect(branchChoices(choices, 2011)).toStrictEqual(choices);
  });
});

describe("分かれた年", () => {
  const base = runSimulation({ initial, seed: 3, choices: [] }, WORLD);

  it("同じ計算なら null、改変した世界なら分岐点の年", () => {
    expect(
      firstDivergenceYear(base, runSimulation({ initial, seed: 3, choices: [] }, WORLD)),
    ).toBeNull();
    const plaza = runSimulation(
      {
        initial: {
          ...initial,
          mode: "counterfactual",
          world: { branchPoints: [{ id: "no-plaza-accord", strength: 1 }] },
        },
        seed: 3,
        choices: [],
      },
      WORLD,
    );
    expect(firstDivergenceYear(base, plaza)).toBe(1986);
  });

  it("選択を変えた分岐は、変えた年に分かれる", () => {
    const changed = runSimulation(
      { initial, seed: 3, choices: [{ year: 2000, allocation }] },
      WORLD,
    );
    expect(firstDivergenceYear(base, changed)).toBe(2000);
  });
});

describe("セーブの枠", () => {
  it("スキーマを通り、読み込むと同じゲームになる。版が違えば理由を返す", () => {
    const session = { initial, seed: 5, choices: [{ year: 2000, allocation }] };
    const slot = newSlot(session, {
      id: "slot-1",
      name: "テスト",
      savedAt: "2026-12-26T00:00:00.000Z",
      dataVersion: WORLD.version,
      parent: { id: "slot-0", branchYear: 2000 },
    });
    expect(SaveSlotSchema.parse(slot)).toStrictEqual(slot);
    expect(sessionOf(slot)).toStrictEqual(session);
    expect(slotCompatibility(slot, WORLD.version)).toBeNull();
    expect(slotCompatibility(slot, "old-data")).toContain("データの版");
  });

  it("設定の説明", () => {
    expect(describeSession(initial)).toBe("史実モード・未来は標準シナリオ・宝塚市・1980年生まれ");
  });
});
