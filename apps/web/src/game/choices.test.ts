import { DEFAULT_ALLOCATIONS } from "@toki/engine";
import { describe, expect, it } from "vitest";
import type { HousePurchase } from "@toki/schema";
import {
  isCompleteAllocation,
  setAllocation,
  setBusinessMove,
  setEventResponse,
  setHousePurchase,
  setJobApplication,
  setTownAction,
} from "./choices";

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

  it("ズームインの決定（住宅購入・就職の応募）を記録し、前の年を変えると後の年の決定は消す", () => {
    const house: HousePurchase = {
      place: "JP-28214",
      landArea: 150,
      floorArea: 100,
      structure: "wood",
      houseType: "general",
      downPayment: 5_000_000,
      loanProduct: "public_fixed",
      loanYears: 35,
    };
    let choices = setJobApplication([], 2008, { firmSize: "small", employment: "regular" });
    choices = setHousePurchase(choices, 2010, house);
    expect(choices.map((choice) => choice.year)).toStrictEqual([2008, 2010]);
    expect(choices[1]?.housePurchase).toBe(house);
    choices = setAllocation(choices, 2009, allocation);
    expect(choices.find((choice) => choice.year === 2010)).toBeUndefined();
    expect(choices[0]?.jobApplication).toStrictEqual({ firmSize: "small", employment: "regular" });
    expect(setJobApplication(choices, 2008, undefined).map((c) => c.year)).toStrictEqual([2009]);
  });

  it("街への働きかけと商売の動き（D8）を記録し、前の年を変えると後の年のものは消す", () => {
    let choices = setTownAction([], 2005, "children");
    choices = setBusinessMove(choices, 2008, "open_shop");
    expect(choices).toStrictEqual([
      { year: 2005, townAction: "children" },
      { year: 2008, businessMove: "open_shop" },
    ]);
    expect(setTownAction(choices, 2005, "elderly")).toStrictEqual([
      { year: 2005, townAction: "elderly" },
    ]);
    expect(setBusinessMove(choices, 2008, undefined)).toStrictEqual([
      { year: 2005, townAction: "children" },
    ]);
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
