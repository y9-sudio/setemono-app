import { describe, expect, it } from "vitest";
import { fixedRateSchedule, monthlyPayment, repayYear } from "./loan";

describe("住宅ローンの返済（元利均等・毎月払い）", () => {
  it("毎月の返済額：3,000万円・年2%・35年なら 約99,379円（月利 2%÷12、円未満を四捨五入）", () => {
    expect(Math.round(monthlyPayment(30_000_000, 2, 420))).toBe(99_379);
  });

  it("金利0%なら元金を回数で割る", () => {
    expect(monthlyPayment(1_200_000, 0, 12)).toBe(100_000);
  });

  it("1年分の返済：返済額 ＝ 利息 ＋ 元金、年末の残高 ＝ 年初 − 元金", () => {
    const year = repayYear(30_000_000, 2, 420);
    expect(year.payment).toBe(year.interest + year.principal);
    expect(year.endBalance).toBe(30_000_000 - year.principal);
    expect(year.interest).toBeGreaterThan(590_000);
    expect(year.interest).toBeLessThan(600_000);
  });

  it("最後の年で残高が0になり、総返済額 ＝ 元金 ＋ 利息の合計", () => {
    const schedule = fixedRateSchedule(10_000_000, 3, 10);
    expect(schedule.years).toHaveLength(10);
    expect(schedule.years.at(-1)?.endBalance).toBe(0);
    expect(schedule.totalPayment).toBe(10_000_000 + schedule.totalInterest);
  });

  it("借入が0なら返済もない", () => {
    expect(repayYear(0, 2, 120)).toStrictEqual({
      payment: 0,
      interest: 0,
      principal: 0,
      endBalance: 0,
    });
  });
});
