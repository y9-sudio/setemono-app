import { describe, expect, it } from "vitest";
import { BranchChangeSchema, ScenarioDefinitionSchema } from "./projection";
import { InitialConditionsSchema, JobApplicationSchema, SaveSlotSchema } from "./save-data";
import { testSaveData } from "./test-fixtures";

const base = testSaveData().initial;

describe("初期条件の世界の設定（P7）", () => {
  it("史実モードに分岐点や入力の書き換えは書けない", () => {
    const result = InitialConditionsSchema.safeParse({
      ...base,
      world: { branchPoints: [{ id: "no-plaza-accord", strength: 1 }] },
    });
    expect(result.success).toBe(false);
  });

  it("改変世界モードには分岐点か入力の書き換えが1つ以上いる", () => {
    expect(InitialConditionsSchema.safeParse({ ...base, mode: "counterfactual" }).success).toBe(
      false,
    );
    expect(
      InitialConditionsSchema.safeParse({
        ...base,
        mode: "counterfactual",
        world: {
          inputEdits: [{ kind: "add", input: "usd_jpy", from: 1990, to: 1995, value: 20 }],
        },
      }).success,
    ).toBe(true);
  });

  it("架空波及の設定は史実モードでも書ける。強さは 0〜1、同じルールの重複は不可", () => {
    const setting = { id: "us-jp.internet_users", enabled: true, lagYears: 3, strength: 0.5 };
    expect(
      InitialConditionsSchema.safeParse({ ...base, world: { spillover: [setting] } }).success,
    ).toBe(true);
    expect(
      InitialConditionsSchema.safeParse({
        ...base,
        world: { spillover: [{ ...setting, strength: 2 }] },
      }).success,
    ).toBe(false);
    expect(
      InitialConditionsSchema.safeParse({ ...base, world: { spillover: [setting, setting] } })
        .success,
    ).toBe(false);
  });

  it("海外の景気が届く強さは 0〜3倍で、史実モードでも書ける（P20）", () => {
    const ok = (overseasStrength: object) =>
      InitialConditionsSchema.safeParse({ ...base, world: { overseasStrength } }).success;
    expect(ok({ CN: 0, DE: 3 })).toBe(true);
    expect(ok({ CN: 3.5 })).toBe(false);
    expect(ok({ US: 1 })).toBe(false);
  });

  it("就職の応募の業種は、製造業か製造業以外。省略もできる（P21）", () => {
    const ok = (industry?: string) =>
      JobApplicationSchema.safeParse({ firmSize: "small", employment: "regular", industry })
        .success;
    expect([ok(), ok("manufacturing"), ok("other"), ok("mining")]).toStrictEqual([
      true,
      true,
      true,
      false,
    ]);
  });

  it("跳ねを外す変更は、from が to より前", () => {
    expect(
      BranchChangeSchema.safeParse({
        kind: "remove_jump",
        input: "oil_price",
        from: 1974,
        to: 1973,
      }).success,
    ).toBe(false);
  });
});

describe("未来シナリオ", () => {
  it("種類は scenario で、仮定を書く", () => {
    const scenario = {
      id: "standard",
      title: "標準",
      kind: "scenario",
      summary: "テスト用",
      population: { JP: "medium", US: "medium" },
      macro: {
        productivityShift: { JP: 0, US: 0 },
        policyRate: { adjustment: 0.2, floor: 0 },
        usdJpy: { target: 150, reachYear: 2030 },
        oilPrice: { annualChange: 2 },
        inflationAnchor: { JP: 2, US: 2, CN: 2, KR: 2, DE: 2 },
      },
      assumptions: ["テスト用の仮定"],
    };
    expect(ScenarioDefinitionSchema.safeParse(scenario).success).toBe(true);
    expect(ScenarioDefinitionSchema.safeParse({ ...scenario, kind: "fact" }).success).toBe(false);
  });
});

describe("セーブの枠", () => {
  const slot = {
    id: "slot-1",
    name: "はじめのセーブ",
    savedAt: "2026-12-26T10:00:00.000Z",
    save: testSaveData(),
  };

  it("分岐でないセーブ・分岐のセーブが通る", () => {
    expect(SaveSlotSchema.safeParse(slot).success).toBe(true);
    expect(
      SaveSlotSchema.safeParse({ ...slot, id: "slot-2", parentId: "slot-1", branchYear: 2000 })
        .success,
    ).toBe(true);
  });

  it("分岐のもとと分かれた年は、両方そろえる", () => {
    expect(SaveSlotSchema.safeParse({ ...slot, parentId: "slot-0" }).success).toBe(false);
    expect(SaveSlotSchema.safeParse({ ...slot, savedAt: "きょう" }).success).toBe(false);
  });
});
