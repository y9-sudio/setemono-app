/**
 * 住宅ローンの返済の計算（元利均等返済、毎月払い）。金額は円、金利は年率（%）。
 * 月の金利は年率 ÷ 12（日本の住宅ローンの一般的な計算のしかた）。端数は1年分をまとめて円に丸める。
 */

/** 毎月の返済額（元利均等）。金利0%なら元金 ÷ 回数。 */
export function monthlyPayment(
  principal: number,
  annualRatePercent: number,
  months: number,
): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePercent / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - (1 + r) ** -months);
}

export interface LoanYear {
  /** その年に返した額（利息＋元金） */
  readonly payment: number;
  readonly interest: number;
  readonly principal: number;
  /** 年末の残高 */
  readonly endBalance: number;
}

/**
 * 1年分（最大12か月）の返済。balance は年の初めの残高、monthsLeft は残りの回数。
 * 金利はその年のあいだ変わらないとする（変動金利の見直しは年1回。ゲームの簡略化）。
 * 毎月の返済額は、その年の初めの残高・残りの回数・金利から計算し直す。
 */
export function repayYear(
  balance: number,
  annualRatePercent: number,
  monthsLeft: number,
): LoanYear {
  if (balance <= 0 || monthsLeft <= 0)
    return { payment: 0, interest: 0, principal: 0, endBalance: 0 };
  const months = Math.min(12, monthsLeft);
  const r = annualRatePercent / 100 / 12;
  const monthly = monthlyPayment(balance, annualRatePercent, monthsLeft);
  let remaining = balance;
  let interest = 0;
  for (let m = 0; m < months; m += 1) {
    const monthInterest = remaining * r;
    interest += monthInterest;
    remaining -= monthly - monthInterest;
  }
  if (months === monthsLeft) remaining = 0; // 最後の回で完済（丸めの誤差を残さない）
  const endBalance = Math.max(0, Math.round(remaining));
  const principal = Math.round(balance) - endBalance;
  const roundedInterest = Math.round(interest);
  return { payment: principal + roundedInterest, interest: roundedInterest, principal, endBalance };
}

export interface LoanSchedule {
  readonly years: readonly LoanYear[];
  readonly totalPayment: number;
  readonly totalInterest: number;
}

/** 金利が全期間変わらないとしたときの返済の予定（見積もり用）。 */
export function fixedRateSchedule(
  principal: number,
  annualRatePercent: number,
  years: number,
): LoanSchedule {
  const out: LoanYear[] = [];
  let balance = principal;
  let monthsLeft = years * 12;
  while (balance > 0 && monthsLeft > 0) {
    const year = repayYear(balance, annualRatePercent, monthsLeft);
    out.push(year);
    balance = year.endBalance;
    monthsLeft -= 12;
  }
  return {
    years: out,
    totalPayment: out.reduce((sum, year) => sum + year.payment, 0),
    totalInterest: out.reduce((sum, year) => sum + year.interest, 0),
  };
}
