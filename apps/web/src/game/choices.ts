import {
  ALLOCATION_TOTAL,
  LIFE_CATEGORIES,
  type Allocation,
  type BusinessMove,
  type CategoryShares,
  type HousePurchase,
  type JobApplication,
  type TownAction,
  type TurnChoice,
} from "@toki/schema";

/**
 * 選択の履歴（TurnChoice[]）を画面の操作で書き換える関数。履歴は年の昇順で、何もしない年は記録しない。
 *
 * ある年の選択を変えると、その後の年に起きる節目が変わりうる。起きなくなった節目への回答が
 * 残るとエンジンが例外にするので、変えた年より後の節目への回答は消す（配分は残す）。
 * ズームインの決定（住宅購入・就職の応募）も、前の年が変わると貯金や段階が変わって選べなくなりうるので、
 * 変えた年より後のものは消す（P5）。街への働きかけと商売の動き（D8）も、立場や貯金が変わりうるので同じ。
 */

function normalize(choices: readonly TurnChoice[]): TurnChoice[] {
  return choices
    .filter(
      (choice) =>
        choice.allocation !== undefined ||
        (choice.eventResponses ?? []).length > 0 ||
        choice.housePurchase !== undefined ||
        choice.jobApplication !== undefined ||
        choice.townAction !== undefined ||
        choice.businessMove !== undefined,
    )
    .toSorted((a, b) => a.year - b.year);
}

function dropLaterResponses(choices: readonly TurnChoice[], year: number): TurnChoice[] {
  return choices.map((choice) => {
    if (choice.year <= year) return choice;
    const {
      eventResponses: _responses,
      housePurchase: _house,
      jobApplication: _job,
      townAction: _action,
      businessMove: _move,
      ...rest
    } = choice;
    return rest;
  });
}

function update(
  choices: readonly TurnChoice[],
  year: number,
  change: (current: TurnChoice) => TurnChoice,
): TurnChoice[] {
  const current = choices.find((choice) => choice.year === year) ?? { year };
  const others = choices.filter((choice) => choice.year !== year);
  return normalize(dropLaterResponses([...others, change(current)], year));
}

/** その年の配分を記録する（undefined なら記録を消して既定の配分に戻す）。 */
export function setAllocation(
  choices: readonly TurnChoice[],
  year: number,
  allocation: Allocation | undefined,
): TurnChoice[] {
  return update(choices, year, (current) => {
    const { allocation: _old, ...rest } = current;
    return allocation === undefined ? rest : { ...rest, allocation };
  });
}

/** その年の節目への回答を記録する。 */
export function setEventResponse(
  choices: readonly TurnChoice[],
  year: number,
  eventId: string,
  optionId: string,
): TurnChoice[] {
  return update(choices, year, (current) => ({
    ...current,
    eventResponses: [
      ...(current.eventResponses ?? []).filter((response) => response.eventId !== eventId),
      { eventId, optionId },
    ],
  }));
}

export function sharesTotal(shares: CategoryShares): number {
  return LIFE_CATEGORIES.reduce((sum, category) => sum + shares[category], 0);
}

export function isCompleteAllocation(allocation: Allocation): boolean {
  return (
    sharesTotal(allocation.time) === ALLOCATION_TOTAL &&
    sharesTotal(allocation.money) === ALLOCATION_TOTAL &&
    sharesTotal(allocation.stamina) === ALLOCATION_TOTAL
  );
}

/** その年の住宅購入を記録する（undefined なら取り消す）。 */
export function setHousePurchase(
  choices: readonly TurnChoice[],
  year: number,
  purchase: HousePurchase | undefined,
): TurnChoice[] {
  return update(choices, year, (current) => {
    const { housePurchase: _old, ...rest } = current;
    return purchase === undefined ? rest : { ...rest, housePurchase: purchase };
  });
}

/** その年の就職の応募を記録する（undefined なら取り消す）。 */
export function setJobApplication(
  choices: readonly TurnChoice[],
  year: number,
  application: JobApplication | undefined,
): TurnChoice[] {
  return update(choices, year, (current) => {
    const { jobApplication: _old, ...rest } = current;
    return application === undefined ? rest : { ...rest, jobApplication: application };
  });
}

/** その年からの街への働きかけを記録する（undefined なら取り消して、前の年からの働きかけを続ける）。 */
export function setTownAction(
  choices: readonly TurnChoice[],
  year: number,
  action: TownAction | undefined,
): TurnChoice[] {
  return update(choices, year, (current) => {
    const { townAction: _old, ...rest } = current;
    return action === undefined ? rest : { ...rest, townAction: action };
  });
}

/** その年の商売の動きを記録する（undefined なら取り消す）。 */
export function setBusinessMove(
  choices: readonly TurnChoice[],
  year: number,
  move: BusinessMove | undefined,
): TurnChoice[] {
  return update(choices, year, (current) => {
    const { businessMove: _old, ...rest } = current;
    return move === undefined ? rest : { ...rest, businessMove: move };
  });
}
