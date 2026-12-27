import {
  LAND_PRICE_TABLE_ID,
  LIFE_PARAMS,
  placeSeriesAt,
  placeTableById,
  quoteHousePurchase,
  type GameState,
  type HouseQuote,
  type SimulationContext,
} from "@toki/engine";
import {
  HOUSE_STRUCTURE_LABELS_JA,
  HOUSE_STRUCTURES,
  HOUSE_TYPE_LABELS_JA,
  HOUSE_TYPES,
  LOAN_PRODUCT_LABELS_JA,
  LOAN_PRODUCTS,
  LOAN_YEARS_MAX,
  type HousePurchase,
  type HouseStructure,
  type HouseType,
  type LoanProduct,
} from "@toki/schema";
import { useMemo, useState } from "react";
import { GameRuleBadge, KindBadge } from "../dashboard/badges";
import { yen } from "../dashboard/format";

/**
 * 住宅購入のズームイン（P5）。その年の地価・建築単価・金利・住宅ローン控除の制度で見積もり、
 * 同じ家を別の市区町村・別のローン・別の年で比べられる。買うと、その年の選択として記録する。
 */

const MAN = 10_000;

function man(value: number): string {
  return `${(value / MAN).toLocaleString("ja-JP", { maximumFractionDigits: 0 })}万円`;
}

function percent(value: number, digits = 2): string {
  return `${value.toFixed(digits)}%`;
}

interface Place {
  readonly code: string;
  readonly name: string;
  readonly parent: string;
}

function placesOf(ctx: SimulationContext, year: number): Place[] {
  const table = placeTableById(ctx, LAND_PRICE_TABLE_ID);
  if (table === undefined) return [];
  return Object.entries(table.places)
    .filter(([code]) => placeSeriesAt(ctx, LAND_PRICE_TABLE_ID, code, year) !== undefined)
    .map(([code, entry]) => ({ code, name: entry.name, parent: entry.parent }))
    .toSorted((a, b) => a.code.localeCompare(b.code));
}

function QuoteSummary({ quote }: { readonly quote: HouseQuote }) {
  const price = quote.price;
  if (price === null) {
    return <p className="warn small">この年・この場所の住宅の値段のデータがありません。</p>;
  }
  const deduction = quote.deduction;
  return (
    <table className="money">
      <tbody>
        <tr>
          <th>
            土地（{price.placeName}の住宅地の平均 {yen(price.landPerM2.value)}/m² ×{" "}
            {quote.purchase.landArea}m²）
          </th>
          <td>
            {yen(price.land)} <KindBadge kind={price.landPerM2.kind} />
          </td>
        </tr>
        <tr>
          <th>
            建物（{price.prefectureName}の建築単価 {yen(price.buildingPerM2.value)}/m² ×{" "}
            {quote.purchase.floorArea}m²）
          </th>
          <td>
            {yen(price.building)} <KindBadge kind={price.buildingPerM2.kind} />
          </td>
        </tr>
        <tr className="total">
          <th>家の値段</th>
          <td>{yen(price.total)}</td>
        </tr>
        <tr>
          <th>頭金</th>
          <td>{yen(quote.purchase.downPayment)}</td>
        </tr>
        <tr>
          <th>借入額</th>
          <td>{yen(quote.loanAmount)}</td>
        </tr>
        {quote.rate !== null && (
          <>
            <tr>
              <th>
                金利（{LOAN_PRODUCT_LABELS_JA[quote.purchase.loanProduct]}）
                {quote.purchase.loanProduct === "private_variable" && "・毎年見直し"}
              </th>
              <td>
                {percent(quote.rate.value, 3)} <KindBadge kind={quote.rate.kind} />
                {quote.purchase.loanProduct === "private_variable" && <GameRuleBadge />}
              </td>
            </tr>
            <tr>
              <th>1年目の返済額</th>
              <td>
                {yen(quote.firstYearPayment)}
                {quote.repaymentRatio !== null &&
                  `（前の年の年収の${Math.round(quote.repaymentRatio * 100)}%）`}
              </td>
            </tr>
            <tr>
              <th>
                総返済額（うち利息）
                {quote.purchase.loanProduct === "private_variable" && "・金利が変わらないとき"}
              </th>
              <td>
                {yen(quote.totalPayment)}（{yen(quote.totalInterest)}）
              </td>
            </tr>
          </>
        )}
        <tr>
          <th>住宅ローン控除</th>
          <td>
            {deduction === null ? (
              <span className="muted">
                {quote.loanAmount > 0 ? "この年の制度データなし" : "借入がない"}
              </span>
            ) : deduction.eligible ? (
              <>
                {deduction.years}年・残高の上限 {man(deduction.balanceCap)}（{deduction.ruleFrom}
                以後の居住の制度） <KindBadge kind={deduction.kind} />
              </>
            ) : (
              <span className="muted">{deduction.reason}</span>
            )}
          </td>
        </tr>
        {deduction?.eligible === true && (
          <tr>
            <th>控除の見込み（税額が足りるとき）</th>
            <td>
              合計 {yen(quote.estimatedDeduction)}（1年目 {yen(quote.deductionByYear[0] ?? 0)}）
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}

export function HousePurchasePanel({
  ctx,
  state,
  year,
  chosen,
  canChoose,
  onBuy,
  onCancel,
  suggestedPlace,
}: {
  readonly ctx: SimulationContext;
  /** その年の初めの状態（前の年を処理し終えた状態） */
  readonly state: GameState;
  readonly year: number;
  /** その年に記録した購入（なければ undefined） */
  readonly chosen: HousePurchase | undefined;
  /** その年に家を買えるか（働いていて、まだ家を持っていない） */
  readonly canChoose: boolean;
  readonly onBuy: (purchase: HousePurchase) => void;
  readonly onCancel: () => void;
  /** 地図で選んだ市区町村（最初に選んでおく場所） */
  readonly suggestedPlace?: string | undefined;
}) {
  const p = state.protagonist;
  const funds = p.housingFund + Math.max(0, p.savings);
  const [place, setPlace] = useState(chosen?.place ?? suggestedPlace ?? ctx.initial.homePlace);
  const [landArea, setLandArea] = useState(chosen?.landArea ?? 150);
  const [floorArea, setFloorArea] = useState(chosen?.floorArea ?? 100);
  const [structure, setStructure] = useState<HouseStructure>(chosen?.structure ?? "wood");
  const [houseType, setHouseType] = useState<HouseType>(chosen?.houseType ?? "general");
  const [downPayment, setDownPayment] = useState(
    chosen?.downPayment ?? Math.floor(funds / MAN) * MAN,
  );
  const [loanProduct, setLoanProduct] = useState<LoanProduct>(
    chosen?.loanProduct ?? "public_fixed",
  );
  const [loanYears, setLoanYears] = useState(chosen?.loanYears ?? LOAN_YEARS_MAX);
  const [compareYear, setCompareYear] = useState(year >= 2005 ? year - 20 : year + 20);

  const places = useMemo(() => placesOf(ctx, year), [ctx, year]);
  const current = places.find((candidate) => candidate.code === place);
  const prefecture = current?.parent ?? places[0]?.parent ?? "";
  const prefectures = useMemo(() => [...new Set(places.map((x) => x.parent))], [places]);

  const purchase: HousePurchase = {
    place,
    landArea,
    floorArea,
    structure,
    houseType,
    downPayment,
    loanProduct,
    loanYears,
  };
  const quote = quoteHousePurchase(ctx, state, year, purchase);
  const otherProduct: LoanProduct =
    loanProduct === "public_fixed" ? "private_variable" : "public_fixed";
  const otherQuote = quoteHousePurchase(ctx, state, year, {
    ...purchase,
    loanProduct: otherProduct,
  });
  const yearQuote = quoteHousePurchase(ctx, state, compareYear, purchase);
  const nearby = places
    .filter((candidate) => candidate.parent === prefecture)
    .map((candidate) => ({
      place: candidate,
      quote: quoteHousePurchase(ctx, state, year, { ...purchase, place: candidate.code }),
    }))
    .toSorted((a, b) => (a.quote.price?.total ?? 0) - (b.quote.price?.total ?? 0));

  if (p.home !== null && chosen === undefined) {
    return (
      <section className="panel">
        <h2>家を買う（ズームイン）</h2>
        <p className="small">
          {p.home.purchaseYear}年に{p.home.price.placeName}
          に買った家に住んでいます（家の買い替えは入れていません）。
        </p>
      </section>
    );
  }

  return (
    <section className="panel zoom">
      <h2>家を買う（ズームイン：{year}年）</h2>
      <p className="small muted">
        新築の一戸建てを、土地と建物に分けて買います。値段・金利・住宅ローン控除は、その年の実際のデータと制度で計算します。
        使えるお金：住宅資金 {yen(p.housingFund)} ＋ 貯金 {yen(Math.max(0, p.savings))}。
      </p>
      {chosen !== undefined && <p className="positive">この年に家を買うことにしています。</p>}
      <div className="form-grid">
        <label>
          都道府県
          <select
            value={prefecture}
            onChange={(e) => {
              const first = places.find((x) => x.parent === e.target.value);
              if (first !== undefined) setPlace(first.code);
            }}
          >
            {prefectures.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          市区町村
          <select
            value={place}
            onChange={(e) => {
              setPlace(e.target.value);
            }}
          >
            {places
              .filter((x) => x.parent === prefecture)
              .map((x) => (
                <option key={x.code} value={x.code}>
                  {x.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          敷地（m²）
          <input
            type="number"
            min={30}
            max={2000}
            value={landArea}
            onChange={(e) => {
              setLandArea(Math.min(2000, Math.max(30, Math.round(Number(e.target.value)))));
            }}
          />
        </label>
        <label>
          延べ床面積（m²）
          <input
            type="number"
            min={30}
            max={1000}
            value={floorArea}
            onChange={(e) => {
              setFloorArea(Math.min(1000, Math.max(30, Math.round(Number(e.target.value)))));
            }}
          />
        </label>
        <label>
          構造
          <select
            value={structure}
            onChange={(e) => {
              setStructure(e.target.value as HouseStructure);
            }}
          >
            {HOUSE_STRUCTURES.map((s) => (
              <option key={s} value={s}>
                {HOUSE_STRUCTURE_LABELS_JA[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          住宅の種類（控除の区分）
          <select
            value={houseType}
            onChange={(e) => {
              setHouseType(e.target.value as HouseType);
            }}
          >
            {HOUSE_TYPES.map((t) => (
              <option key={t} value={t}>
                {HOUSE_TYPE_LABELS_JA[t]}
              </option>
            ))}
          </select>
        </label>
        <label>
          頭金（万円）
          <input
            type="number"
            min={0}
            value={Math.round(downPayment / MAN)}
            onChange={(e) => {
              setDownPayment(Math.max(0, Math.round(Number(e.target.value))) * MAN);
            }}
          />
        </label>
        <label>
          ローン
          <select
            value={loanProduct}
            onChange={(e) => {
              setLoanProduct(e.target.value as LoanProduct);
            }}
          >
            {LOAN_PRODUCTS.map((x) => (
              <option key={x} value={x}>
                {LOAN_PRODUCT_LABELS_JA[x]}
              </option>
            ))}
          </select>
        </label>
        <label>
          返済期間（年）
          <input
            type="number"
            min={1}
            max={LOAN_YEARS_MAX}
            value={loanYears}
            onChange={(e) => {
              setLoanYears(
                Math.min(LOAN_YEARS_MAX, Math.max(1, Math.round(Number(e.target.value)))),
              );
            }}
          />
        </label>
      </div>

      <QuoteSummary quote={quote} />
      {quote.problems.length > 0 && (
        <ul className="warn small">
          {quote.problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
      <p className="small muted">
        審査は「1年目の返済額が前の年の年収の
        {Math.round(LIFE_PARAMS.housing.maxRepaymentRatio * 100)}
        %以下」 <GameRuleBadge />
        。諸費用・固定資産税は入れていません。
      </p>
      <div className="buttons">
        <button
          type="button"
          disabled={!canChoose || quote.problems.length > 0}
          onClick={() => {
            onBuy(purchase);
          }}
        >
          この家を買う
        </button>
        {chosen !== undefined && (
          <button type="button" onClick={onCancel}>
            買うのをやめる
          </button>
        )}
      </div>

      <h3>同じ家を、もう一つのローンで</h3>
      <QuoteSummary quote={otherQuote} />

      <h3>同じ家を、{prefecture}のほかの市区町村で（安い順）</h3>
      <table className="compare">
        <thead>
          <tr>
            <th>市区町村</th>
            <th>土地（円/m²）</th>
            <th>家の値段</th>
            <th>1年目の返済</th>
            <th>控除の見込み</th>
            <th>買えるか</th>
          </tr>
        </thead>
        <tbody>
          {nearby.map(({ place: x, quote: q }) => (
            <tr key={x.code} className={x.code === place ? "selected" : ""}>
              <td>
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    setPlace(x.code);
                  }}
                >
                  {x.name}
                </button>
              </td>
              <td>{q.price === null ? "—" : yen(q.price.landPerM2.value)}</td>
              <td>{q.price === null ? "—" : man(q.price.total)}</td>
              <td>{man(q.firstYearPayment)}</td>
              <td>{man(q.estimatedDeduction)}</td>
              <td>{q.problems.length === 0 ? "○" : "×"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>
        もしも、同じ家を
        <select
          value={compareYear}
          onChange={(e) => {
            setCompareYear(Number(e.target.value));
          }}
        >
          {Array.from({ length: ctx.initial.endYear - 1988 + 1 }, (_, i) => 1988 + i).map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        年に買っていたら（値段・金利・控除の制度だけを比べる）
      </h3>
      <QuoteSummary quote={yearQuote} />
    </section>
  );
}
