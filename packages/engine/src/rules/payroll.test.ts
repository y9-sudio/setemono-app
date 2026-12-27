import { describe, expect, it } from "vitest";
import { testRules } from "../test-helpers";
import { indexRules } from "./lookup";
import {
  EMPTY_PENSION_RECORD,
  healthInsuranceRuleId,
  incomeTax,
  pensionBenefit,
  residentTax,
  socialInsurance,
  sumItems,
} from "./payroll";

const rules = indexRules(testRules());

describe("socialInsurance", () => {
  const pay = { scheduled: 4_000_000, bonus: 1_000_000 };

  it("料率 × 被保険者の負担割合 × 給与。賞与を含めない時代の厚生年金は毎月の給与だけ", () => {
    const before = socialInsurance(rules, 2002, pay, "JP-28214");
    expect(before.welfarePension).toMatchObject({ status: "ok", amount: 4_000_000 * 0.1 * 0.5 });
    const after = socialInsurance(rules, 2020, pay, "JP-28214");
    expect(after.welfarePension).toMatchObject({ status: "ok", amount: 5_000_000 * 0.18 * 0.5 });
    expect(after.healthInsurance).toMatchObject({ status: "ok", amount: 5_000_000 * 0.1 * 0.5 });
    expect(after.employmentInsurance).toMatchObject({ status: "ok", amount: 5_000_000 * 0.005 });
  });

  it("制度データのない年は no_data にして、その項目を引かない", () => {
    const result = socialInsurance(rules, 2002, pay, "JP-28214");
    expect(result.healthInsurance).toMatchObject({ status: "no_data", amount: 0 });
    expect(result.employmentInsurance.basis).toStrictEqual(["jp.employment_insurance"]);
    expect(sumItems([result.welfarePension, result.healthInsurance])).toBe(200_000);
  });

  it("給与がなければかからない", () => {
    expect(
      socialInsurance(rules, 2020, { scheduled: 0, bonus: 0 }, "JP-28214").welfarePension.status,
    ).toBe("not_applicable");
  });

  it("健康保険の制度IDは都道府県ごと", () => {
    expect(healthInsuranceRuleId("JP-28214")).toBe("jp-28.health_insurance");
    expect(healthInsuranceRuleId("JP-13")).toBe("jp-13.health_insurance");
  });
});

describe("incomeTax", () => {
  it("給与 − 給与所得控除 − 社会保険料 − 基礎控除 を千円未満切り捨てて、累進税率をかける", () => {
    // 給与 500万円：給与所得控除 = 0.2 × 500万 + 44万 = 144万、基礎控除 48万、社会保険料 70万
    const result = incomeTax(rules, 2020, 5_000_000, 700_000);
    expect(result.employmentIncomeDeduction.amount).toBe(1_440_000);
    expect(result.basicDeduction.amount).toBe(480_000);
    expect(result.taxableIncome).toBe(2_380_000);
    // 195万 × 5% + 43万 × 10%
    expect(result.incomeTax).toMatchObject({ status: "ok", amount: 97_500 + 43_000, kind: "fact" });
    expect(result.reconstructionSurtax.amount).toBe(Math.round(140_500 * 0.021));
  });

  it("控除か税率のどれかがない年は、所得税を no_data にして足りない制度を記録する", () => {
    const result = incomeTax(rules, 2010, 5_000_000, 700_000);
    expect(result.incomeTax.status).toBe("no_data");
    expect(result.incomeTax.basis).toStrictEqual([
      "jp.employment_income_deduction",
      "jp.basic_deduction",
    ]);
    expect(result.taxableIncome).toBeNull();
  });

  it("2026年以降は最後の版を延ばしたシナリオとして示す", () => {
    expect(incomeTax(rules, 2030, 5_000_000, 700_000).incomeTax.kind).toBe("scenario");
  });
});

describe("residentTax", () => {
  it("前の年の所得に、その年度の税率と基礎控除をあてはめる", () => {
    const previous = incomeTax(rules, 2021, 5_000_000, 700_000);
    const item = residentTax(rules, 2022, {
      year: 2021,
      gross: 5_000_000,
      employmentIncomeDeduction: previous.employmentIncomeDeduction,
      socialInsurancePaid: 700_000,
    });
    // (500万 − 144万 − 70万 − 43万) × 10%
    expect(item).toMatchObject({ status: "ok", amount: 243_000 });
  });

  it("前の年の所得がなければかからず、制度データがない年度は no_data", () => {
    expect(residentTax(rules, 2022, null).status).toBe("not_applicable");
    const previous = incomeTax(rules, 2020, 5_000_000, 700_000);
    const item = residentTax(rules, 2021, {
      year: 2020,
      gross: 5_000_000,
      employmentIncomeDeduction: previous.employmentIncomeDeduction,
      socialInsurancePaid: 700_000,
    });
    expect(item).toMatchObject({ status: "no_data", basis: ["jp.resident_tax_basic_deduction"] });
  });
});

describe("pensionBenefit", () => {
  const record = {
    ...EMPTY_PENSION_RECORD,
    basicMonths: 480,
    monthsBefore2003: 120,
    indexedPayBefore2003: 30_000,
    monthsFrom2003: 240,
    indexedPayFrom2003: 100_000,
  };

  it("基礎年金は満額 × 納付月数 ÷ 480、報酬比例は（記録 × 受け取る年の賃金指数）× 給付乗率", () => {
    const result = pensionBenefit(rules, 2030, record, { value: 120, kind: "scenario" }, 1965);
    expect(result.basic).toMatchObject({ status: "ok", amount: 800_000, kind: "scenario" });
    expect(result.earningsRelated.amount).toBe(
      Math.round(120 * (30_000 * 0.007 + 100_000 * 0.005)),
    );
    const half = pensionBenefit(
      rules,
      2030,
      { ...record, basicMonths: 240 },
      { value: 120, kind: "fact" },
      1965,
    );
    expect(half.basic.amount).toBe(400_000);
  });

  it("制度データがない年は no_data", () => {
    const item = pensionBenefit(rules, 2020, record, { value: 100, kind: "fact" }, 1955).basic;
    expect(item).toMatchObject({ status: "no_data", basis: ["jp.old_age_pension"] });
  });

  it("加入可能年数と乗率は生まれた年の経過措置、2000年3月までは引き下げ前の乗率（P11）", () => {
    const wage = { value: 100, kind: "fact" } as const;
    const cohort = pensionBenefit(rules, 1995, { ...record, basicMonths: 300 }, wage, 1930);
    // 1930年7月1日生まれ：加入可能年数30年（360か月）、乗率は 0.01
    expect(cohort.basic).toMatchObject({
      amount: Math.round((700_000 * 300) / 360),
      kind: "fact",
    });
    expect(cohort.earningsRelated.amount).toBe(Math.round(100 * (30_000 * 0.01 + 100_000 * 0.006)));
  });

  it("経過措置の表より前に生まれた人（旧い制度）は、最初の版で計算した推計（extrapolation）", () => {
    const old = pensionBenefit(rules, 1995, record, { value: 100, kind: "fact" }, 1925);
    expect(old.basic).toMatchObject({ amount: 700_000, kind: "extrapolation" });
  });
});
