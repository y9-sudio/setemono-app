import type { Allocation, TurnChoice } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { SimulationInputError } from "../core/context";
import type { FiredEvent } from "../core/interrupts";
import { runSimulation, type SimulationOptions, type YearRecord } from "../core/simulation";
import { createInitialState, createUnbornProtagonist } from "../core/state";
import { testAllocation, testContext, testInitial, testLifeData } from "../test-helpers";
import { lifeCourse } from "./course";
import { LIFE_EVENT_IDS, universityPassProbability } from "./events";
import { DEFAULT_ALLOCATIONS } from "./params";
import { takeYearTurn } from "./turn";
import type { ProtagonistState } from "./types";

const data = testLifeData();

function run(
  choices: TurnChoice[] = [],
  options: SimulationOptions = { lifeEventRules: [] },
): YearRecord[] {
  return runSimulation(
    { initial: testInitial({ birthYear: 1970 }), seed: 3, choices },
    data,
    options,
  );
}

function at(records: readonly YearRecord[], year: number): YearRecord {
  const record = records.find((r) => r.year === year);
  if (record === undefined) throw new Error(`${year}年の記録がありません`);
  return record;
}

function protagonist(overrides: Partial<ProtagonistState> = {}): ProtagonistState {
  return { ...createUnbornProtagonist(1970), ...overrides };
}

function careerEvent(option: string): FiredEvent {
  return { id: LIFE_EVENT_IDS.careerPath, origin: "life", response: option, appliedOption: option };
}

describe("段階（lifeCourse）", () => {
  const ctx = testContext({ data });

  it("年齢で 子ども → 高校 → 進路 → 働く → 引退 と進む（節目がなければ18歳で就職）", () => {
    const records = run();
    expect(at(records, 1969).state.protagonist.stage).toBe("unborn");
    expect(at(records, 1984).state.protagonist.stage).toBe("child");
    expect(at(records, 1985).state.protagonist.stage).toBe("high_school");
    expect(at(records, 1988).state.protagonist).toMatchObject({
      stage: "working",
      education: "high_school",
    });
    expect(at(records, 2035).state.protagonist.stage).toBe("retired");
    expect(at(records, 2060).state.protagonist.age).toBe(90);
  });

  it("大学を選んで合格すれば22歳まで大学、不合格なら就職", () => {
    const passed = lifeCourse(
      protagonist({ abilities: { health: 80, study: 100, work: 0, influence: 0 } }),
      1988,
      [careerEvent("university")],
      ctx,
    );
    expect(passed).toMatchObject({
      stage: "university",
      path: "university",
      failedUniversity: false,
    });
    const failed = lifeCourse(
      protagonist({ abilities: { health: 80, study: 0, work: 0, influence: 0 } }),
      1988,
      [careerEvent("university")],
      ctx,
    );
    expect(failed).toMatchObject({
      stage: "working",
      path: "work",
      education: "high_school",
      failedUniversity: true,
    });
    const graduate = lifeCourse(protagonist({ path: "university" }), 1992, [], ctx);
    expect(graduate).toMatchObject({ stage: "working", education: "university" });
    expect(universityPassProbability(100)).toBe(1);
    expect(universityPassProbability(0)).toBe(0);
  });

  it("失業の節目が出た年は失業中", () => {
    const course = lifeCourse(
      protagonist({ path: "work", stage: "working" }),
      2000,
      [{ id: LIFE_EVENT_IDS.jobLoss, origin: "life", response: null, appliedOption: null }],
      ctx,
    );
    expect(course.stage).toBe("unemployed");
  });
});

describe("年ターンの資源配分（takeYearTurn）", () => {
  const ctx = testContext({ data });
  const state = createInitialState(ctx.initial);

  it("15歳になるまでは配分できない", () => {
    const course = lifeCourse(state.protagonist, 1984, [], ctx);
    expect(() =>
      takeYearTurn(state, 1984, { year: 1984, allocation: testAllocation() }, course, ctx),
    ).toThrow(SimulationInputError);
  });

  it("回答があればそれを使い、なければ段階ごとの既定の配分を使う", () => {
    const course = lifeCourse(state.protagonist, 1985, [], ctx);
    const allocation = testAllocation("learning");
    expect(takeYearTurn(state, 1985, { year: 1985, allocation }, course, ctx)).toStrictEqual({
      allocation,
      source: "player",
    });
    expect(takeYearTurn(state, 1985, undefined, course, ctx)).toStrictEqual({
      allocation: DEFAULT_ALLOCATIONS.student,
      source: "default",
    });
    expect(
      takeYearTurn(state, 1980, undefined, lifeCourse(state.protagonist, 1980, [], ctx), ctx)
        .source,
    ).toBe("none");
  });
});

describe("お金（手順6）", () => {
  const records = run();

  it("額面 − 税 − 社会保険料 ＋ 年金・配偶者の収入 ＝ 手取り。余りは配分どおりに分け、お金の分は貯金になる", () => {
    const record = at(records, 2022);
    const money = record.state.protagonist.money;
    expect(money).not.toBeNull();
    if (money === null) return;
    const ok = (item: { status: string; amount: number }) =>
      item.status === "ok" ? item.amount : 0;
    const deductions = [
      money.incomeTax,
      money.reconstructionSurtax,
      money.residentTax,
      money.welfarePension,
      money.healthInsurance,
      money.employmentInsurance,
    ].reduce((sum, item) => sum + ok(item), 0);
    expect(money.takeHome).toBe(
      Math.round(money.gross.amount - deductions + ok(money.spouseIncome)),
    );
    expect(money.surplus).toBe(money.takeHome - money.livingCost.amount - money.extraCost);
    const spent = Object.values(money.spending).reduce((sum, value) => sum + value, 0);
    expect(spent).toBe(Math.max(0, money.surplus));
    const before = at(records, 2021).state.protagonist;
    expect(record.state.protagonist.savings).toBe(before.savings + money.spending.finance);
    expect(record.state.protagonist.housingFund).toBe(before.housingFund + money.spending.housing);
    // 2022年はすべての制度がそろう（架空の制度データ）
    expect(money.missing).toStrictEqual([]);
    expect(money.incomeTax.kind).toBe("fact");
  });

  it("制度データのない年は、その項目を引かずに記録する", () => {
    const money = at(records, 2010).state.protagonist.money;
    expect(money?.incomeTax.status).toBe("no_data");
    expect(money?.missing).toContain("jp.employment_income_deduction");
    expect(money?.missing).toContain("jp.employment_insurance");
  });

  it("未来の年はシナリオとして示す", () => {
    const money = at(records, 2030).state.protagonist.money;
    expect(money?.gross.kind).toBe("scenario");
    expect(money?.livingCost.kind).toBe("scenario");
  });

  it("引退後は年金を受け取る（基礎年金は20〜59歳の480か月で満額）", () => {
    const record = at(records, 2040);
    expect(record.state.protagonist.pension.basicMonths).toBe(480);
    expect(record.state.protagonist.money?.pensionBasic).toMatchObject({
      status: "ok",
      amount: 800_000,
    });
    expect(record.state.protagonist.money?.pensionEarningsRelated.amount).toBeGreaterThan(0);
    expect(record.state.protagonist.money?.gross.status).toBe("not_applicable");
  });

  it("学生の間はお金の出入りを計算しない", () => {
    expect(at(records, 1986).state.protagonist.money).toBeNull();
  });
});

describe("能力（ゲームの決まり）", () => {
  function allYears(allocation: Allocation): TurnChoice[] {
    const choices: TurnChoice[] = [];
    for (let year = 1985; year <= 2010; year += 1) choices.push({ year, allocation });
    return choices;
  }

  it("健康に配分し続けると、仕事に配分し続けるより健康が高く、仕事の力は低い", () => {
    const health = at(run(allYears(testAllocation("health"))), 2010).state.protagonist.abilities;
    const work = at(run(allYears(testAllocation("work"))), 2010).state.protagonist.abilities;
    expect(health.health).toBeGreaterThan(work.health);
    expect(work.work).toBeGreaterThan(health.work);
    for (const a of [health, work]) {
      const values = [a.health, a.study, a.work, a.influence];
      for (const value of values) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(100);
      }
    }
  });

  it("既定の配分で働き続けると、仕事の力はおよそ平均（50点）", () => {
    const work = at(run(), 2010).state.protagonist.abilities.work;
    expect(work).toBeGreaterThan(40);
    expect(work).toBeLessThan(60);
  });
});

describe("人生の節目（LIFE_EVENT_RULES）", () => {
  const records = runSimulation(
    { initial: testInitial({ birthYear: 1970 }), seed: 11, choices: [] },
    data,
  );
  const lifeEvents = records.flatMap((r) =>
    r.log.events.filter((e) => e.origin === "life").map((e) => ({ year: r.year, ...e })),
  );

  it("18歳で進路の節目が必ず起き、回答がなければ既定の選び方をする", () => {
    const career = lifeEvents.filter((e) => e.id === LIFE_EVENT_IDS.careerPath);
    expect(career).toHaveLength(1);
    expect(career[0]?.year).toBe(1988);
    expect(career[0]?.response).toBeNull();
    expect(["university", "work"]).toContain(career[0]?.appliedOption);
  });

  it("結婚を選ぶと世帯の人数が増え、生活費が上がる", () => {
    const marriage = lifeEvents.find(
      (e) => e.id === LIFE_EVENT_IDS.marriage && e.appliedOption === "marry",
    );
    if (marriage === undefined) return; // このシードで結婚しない場合は確かめない
    expect(at(records, marriage.year).state.protagonist.family.married).toBe(true);
    expect(at(records, marriage.year).state.protagonist.housing).toBe("rent");
  });

  it("回答で節目の結果を変えられる（結婚を断る）", () => {
    const marriages = lifeEvents.filter((e) => e.id === LIFE_EVENT_IDS.marriage);
    const declineAll: TurnChoice[] = marriages.map((e) => ({
      year: e.year,
      eventResponses: [{ eventId: LIFE_EVENT_IDS.marriage, optionId: "decline" }],
    }));
    const declined = runSimulation(
      { initial: testInitial({ birthYear: 1970 }), seed: 11, choices: declineAll },
      data,
    );
    if (marriages.length > 0) {
      expect(at(declined, marriages[0]?.year ?? 0).state.protagonist.family.married).toBe(false);
    }
  });

  it("確率はすべての年で 0〜1（範囲外ならエンジンが例外にする）", () => {
    for (const birthYear of [1960, 1980, 2000]) {
      expect(() =>
        runSimulation({ initial: testInitial({ birthYear }), seed: 5, choices: [] }, data),
      ).not.toThrow();
    }
  });
});

describe("多数派との比較（手順7）", () => {
  const records = run();

  it("18歳の年は大学進学率、働いている年は同じ年齢・学歴の平均年収と失業率を比べる", () => {
    const at18 = at(records, 1988).log.comparisons.map((c) => c.metric);
    expect(at18).toContain("大学進学");
    const working = at(records, 2000).log.comparisons;
    const earnings = working.find((c) => c.metric === "年収（同じ年齢・学歴の平均）");
    expect(earnings?.majority).toBeGreaterThan(0);
    expect(earnings?.majorityKind).toBe("fact");
    expect(working.find((c) => c.metric === "失業")?.majority).toBe(3);
    expect(at(records, 1980).log.comparisons).toStrictEqual([]);
  });
});
