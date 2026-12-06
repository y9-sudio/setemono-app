/**
 * 実データで人生モデル（P4）を回す。P4 の完了条件：1960〜2000年生まれの主人公で2060年まで通しで遊べる。
 * - 1960・1980・2000年生まれで、1960〜2060年を最後まで計算できる（例外が出ない）
 * - 同じ入力なら全年が一致する（ルール3）
 * - 数値が有限で、能力は 0〜100、段階の順序がおかしくない
 * - 2025年の制度で計算した所得税・社会保険料が、出典の制度から手で計算した値と一致する
 */
import {
  incomeTax,
  indexRules,
  runSimulation,
  socialInsurance,
  type SimulationInput,
  type WorldData,
  type YearRecord,
} from "@toki/engine";
import { describe, expect, it } from "vitest";
import { loadEventCards, loadIndicators, loadRules, loadTables } from "../support/load-data";

const data: WorldData = {
  version: "life-test",
  eventCards: loadEventCards(),
  indicators: loadIndicators(),
  rules: loadRules(),
  tables: loadTables(),
};

function input(birthYear: number, seed = 1): SimulationInput {
  return {
    initial: {
      mode: "historical",
      futureScenario: "standard",
      birthYear,
      homePlace: "JP-28214",
      startYear: 1960,
      endYear: 2060,
    },
    seed,
    choices: [],
  };
}

const STAGE_ORDER = ["unborn", "child", "high_school", "university", "working", "retired"];

function stageRank(stage: string): number {
  return STAGE_ORDER.indexOf(stage === "unemployed" ? "working" : stage);
}

function finiteNumbers(value: unknown, path: string, out: string[]): void {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) out.push(path);
  } else if (Array.isArray(value)) {
    value.forEach((child, index) => {
      finiteNumbers(child, `${path}[${index}]`, out);
    });
  } else if (typeof value === "object" && value !== null) {
    for (const [key, child] of Object.entries(value)) finiteNumbers(child, `${path}.${key}`, out);
  }
}

describe.each([1960, 1980, 2000])("%i年生まれの主人公で2060年まで通しで計算する", (birthYear) => {
  const records: YearRecord[] = runSimulation(input(birthYear), data);

  it("1960〜2060年の全年を計算でき、同じ入力なら完全に一致する", () => {
    expect(records).toHaveLength(101);
    expect(records.at(-1)?.state.protagonist.age).toBe(2060 - birthYear);
    expect(JSON.stringify(runSimulation(input(birthYear), data))).toBe(JSON.stringify(records));
  });

  it("数値はすべて有限で、能力は0〜100、段階は前に戻らない", () => {
    const bad: string[] = [];
    let rank = 0;
    for (const record of records) {
      finiteNumbers(record.state.protagonist, `${record.year}`, bad);
      const p = record.state.protagonist;
      for (const value of Object.values(p.abilities)) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(100);
      }
      const next = stageRank(p.stage);
      expect(next, `${record.year} ${p.stage}`).toBeGreaterThanOrEqual(rank);
      rank = next;
    }
    expect(bad).toStrictEqual([]);
  });

  it("働いている年は給与を計算でき、2023年以降は税・社会保険料がすべてそろう", () => {
    for (const record of records) {
      const p = record.state.protagonist;
      if (p.stage !== "working" || p.money === null) continue;
      expect(p.money.gross.status, `${record.year}`).toBe("ok");
      expect(p.money.welfarePension.status, `${record.year}`).toBe("ok");
      if (record.year >= 2023) {
        // 2022年の住民税は前の年（2021年）の給与所得控除がないので no_data のことがある
        expect(p.money.missing, `${record.year}`).toStrictEqual([]);
      }
      if (record.year > 2025) expect(p.money.gross.kind).toBe("scenario");
    }
  });

  it("多数派との比較を記録する（18歳の大学進学、働いている年の年収）", () => {
    const at18 = records.find((r) => r.year === birthYear + 18);
    expect(at18?.log.comparisons.map((c) => c.metric)).toContain("大学進学");
    const earnings = records.filter((r) =>
      r.log.comparisons.some((c) => c.metric === "年収（同じ年齢・学歴の平均）"),
    );
    expect(earnings.length).toBeGreaterThan(20);
  });
});

describe("2025年の制度で、給与500万円の天引きを手で計算した値と比べる", () => {
  const rules = indexRules(data.rules ?? []);
  const pay = { scheduled: 4_000_000, bonus: 1_000_000 };

  it("社会保険料：厚生年金 18.3%、協会けんぽ兵庫 10.16%、雇用保険 0.55% の被保険者負担", () => {
    const result = socialInsurance(rules, 2025, pay, "JP-28214");
    expect(result.welfarePension.amount).toBe(Math.round(5_000_000 * 0.183 * 0.5));
    expect(result.healthInsurance.amount).toBe(Math.round(5_000_000 * 0.1016 * 0.5));
    expect(result.employmentInsurance.amount).toBe(Math.round(5_000_000 * 0.0055));
  });

  it("所得税：給与所得控除 144万円、基礎控除 68万円（合計所得356万円）、課税所得を千円未満切り捨て", () => {
    const social = socialInsurance(rules, 2025, pay, "JP-28214");
    const paid =
      social.welfarePension.amount +
      social.healthInsurance.amount +
      social.employmentInsurance.amount;
    const result = incomeTax(rules, 2025, 5_000_000, paid);
    expect(result.employmentIncomeDeduction.amount).toBe(1_440_000);
    expect(result.basicDeduction.amount).toBe(680_000);
    const taxable = Math.floor((5_000_000 - 1_440_000 - paid - 680_000) / 1000) * 1000;
    expect(result.taxableIncome).toBe(taxable);
    expect(result.incomeTax.amount).toBe(
      Math.round(1_950_000 * 0.05 + (taxable - 1_950_000) * 0.1),
    );
    expect(result.reconstructionSurtax.amount).toBe(Math.round(result.incomeTax.amount * 0.021));
  });
});
