import type { YearMoney } from "@toki/engine";
import { LIFE_CATEGORIES, LIFE_CATEGORY_LABELS_JA } from "@toki/schema";
import { GameRuleBadge, MoneyCell } from "./badges";
import { yen } from "./format";

/** その年のお金の計算（額面 → 税・社会保険料 → 手取り → 生活費 → 配分）。 */
export function MoneyPanel({ money }: { readonly money: YearMoney | null }) {
  if (money === null) {
    return (
      <section className="panel">
        <h2>お金</h2>
        <p className="muted">
          この年はお金の出入りを計算しません（子ども・学生の間は親が負担。亡くなった後はない）。
        </p>
      </section>
    );
  }
  const rows: [string, React.ReactNode][] = [
    ["給与（額面）", <MoneyCell key="g" item={money.gross} />],
    ["　給与所得控除", <MoneyCell key="e" item={money.employmentIncomeDeduction} />],
    ["　基礎控除", <MoneyCell key="b" item={money.basicDeduction} />],
    [
      "住宅ローン控除（控除額）",
      <span key="hd">
        <MoneyCell item={money.housingLoanDeduction} />
        {money.housingLoanDeduction.status === "ok" &&
          `（所得税から ${yen(money.housingLoanTaxCredit)} を引いた）`}
      </span>,
    ],
    ["所得税（控除の後）", <MoneyCell key="it" item={money.incomeTax} sign="−" />],
    ["復興特別所得税", <MoneyCell key="rs" item={money.reconstructionSurtax} sign="−" />],
    [
      "住民税（前の年の所得から）",
      <span key="rt">
        <MoneyCell item={money.residentTax} sign="−" />
        {money.housingLoanResidentCredit > 0 &&
          `（住宅ローン控除の繰り越し ${yen(money.housingLoanResidentCredit)} を引いた）`}
      </span>,
    ],
    ["厚生年金保険料", <MoneyCell key="wp" item={money.welfarePension} sign="−" />],
    ["健康保険料", <MoneyCell key="hi" item={money.healthInsurance} sign="−" />],
    ["雇用保険料", <MoneyCell key="ei" item={money.employmentInsurance} sign="−" />],
    ["老齢基礎年金", <MoneyCell key="pb" item={money.pensionBasic} sign="＋" />],
    [
      "老齢厚生年金（報酬比例）",
      <MoneyCell key="pe" item={money.pensionEarningsRelated} sign="＋" />,
    ],
    [
      "配偶者の収入",
      <span key="sp">
        <MoneyCell item={money.spouseIncome} sign="＋" />{" "}
        {money.spouseIncome.status === "ok" && <GameRuleBadge />}
      </span>,
    ],
  ];
  return (
    <section className="panel">
      <h2>お金（円/年）</h2>
      <table className="money">
        <tbody>
          {rows.map(([label, cell]) => (
            <tr key={label}>
              <th>{label}</th>
              <td>{cell}</td>
            </tr>
          ))}
          <tr className="total">
            <th>手取り</th>
            <td>{yen(money.takeHome)}</td>
          </tr>
          <tr>
            <th>生活費</th>
            <td>
              <MoneyCell item={money.livingCost} sign="−" />
            </td>
          </tr>
          {money.loanRepayment.status !== "not_applicable" && (
            <tr>
              <th>
                住宅ローンの返済
                {money.loanRate !== null && `（金利 ${money.loanRate.value.toFixed(3)}%）`}
              </th>
              <td>
                <MoneyCell item={money.loanRepayment} sign="−" />
                {money.loanInterest > 0 && `（うち利息 ${yen(money.loanInterest)}）`}
              </td>
            </tr>
          )}
          {money.extraCost > 0 && (
            <tr>
              <th>治療費</th>
              <td>
                −{yen(money.extraCost)} <GameRuleBadge />
              </td>
            </tr>
          )}
          <tr className="total">
            <th>残り</th>
            <td className={money.surplus < 0 ? "negative" : ""}>{yen(money.surplus)}</td>
          </tr>
        </tbody>
      </table>
      {money.surplus > 0 && (
        <p className="small">
          残りの使い道（お金の配分）：
          {LIFE_CATEGORIES.filter((c) => money.spending[c] > 0)
            .map((c) => `${LIFE_CATEGORY_LABELS_JA[c]} ${yen(money.spending[c])}`)
            .join("、")}
          。「お金」は貯金、「住まい」は住宅資金になります。
        </p>
      )}
      {money.missing.length > 0 && (
        <p className="small warn">
          この年は次のデータがなく、その項目を計算に入れていません：{money.missing.join("、")}
          （推測で埋めません。data/TODO.md に記録）
        </p>
      )}
    </section>
  );
}
