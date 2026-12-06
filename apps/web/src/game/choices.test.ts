import { DEFAULT_ALLOCATIONS } from "@toki/engine";
import { describe, expect, it } from "vitest";
import { isCompleteAllocation, setAllocation, setEventResponse } from "./choices";

const allocation = DEFAULT_ALLOCATIONS.working;

describe("選択の履歴の書き換え", () => {
  it("配分と回答を年ごとに記録し、年の昇順に並べる", () => {
    let choices = setAllocation([], 2000, allocation);
    choices = setEventResponse(choices, 1990, "life-marriage", "marry");
    expect(choices.map((choice) => choice.year)).toStrictEqual([1990, 2000]);
    expect(choices[1]?.allocation).toBe(allocation);
  });

  it("ある年を変えると、その後の年の回答は消す（配分は残す）", () => {
    let choices = setEventResponse([], 2005, "life-marriage", "marry");
    choices = setAllocation(choices, 2005, allocation);
    choices = setAllocation(choices, 1995, allocation);
    expect(choices.find((choice) => choice.year === 2005)).toStrictEqual({
      year: 2005,
      allocation,
    });
  });

  it("既定に戻すと記録を消し、何もない年は残さない", () => {
    const choices = setAllocation(setAllocation([], 2000, allocation), 2000, undefined);
    expect(choices).toStrictEqual([]);
  });

  it("同じ節目への回答は最後のものだけ残す", () => {
    let choices = setEventResponse([], 2000, "life-illness", "treat");
    choices = setEventResponse(choices, 2000, "life-illness", "rest");
    expect(choices[0]?.eventResponses).toStrictEqual([
      { eventId: "life-illness", optionId: "rest" },
    ]);
  });

  it("配分の合計が100のときだけ完成", () => {
    expect(isCompleteAllocation(allocation)).toBe(true);
    expect(isCompleteAllocation({ ...allocation, time: { ...allocation.time, work: 0 } })).toBe(
      false,
    );
  });
});
