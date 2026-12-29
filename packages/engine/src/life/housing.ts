import type { DataKind, HousePurchase, LoanProduct } from "@toki/schema";
import { SimulationInputError, type SimulationContext } from "../core/context";
import type { GameState, IndicatorValue } from "../core/state";
import {
  deductionForYear,
  planDeduction,
  type DeductionPlan,
} from "../rules/housing-loan-deduction";
import { combineKinds, type MoneyItem } from "../rules/payroll";
import { indicatorAt, placeSeriesAt, placeTableById } from "./economy";
import { fixedRateSchedule, monthlyPayment, repayYear } from "./loan";
import { LIFE_PARAMS } from "./params";
import type { ProtagonistState } from "./types";
import { rulesOf } from "./rules-index";
import { offsetsInYear, shiftByPercent } from "../region/influence";
import { isInHomeTown } from "../region/place";

/**
 * 住宅購入のズームイン（P5）。新築の一戸建てを、土地と建物に分けて買う。
 * 値段：土地 ＝ 市区町村の住宅地の平均価格 × 敷地の面積、建物 ＝ 都道府県の建築単価 × 延べ床面積。
 * ローン：公的な固定金利（旧住宅金融公庫の基準金利）か、民間の変動金利（短期プライムレート＋上乗せ）。
 * 住宅ローン控除：住み始めた年の制度（rules/housing-loan-deduction.ts）。
 */

export const LAND_PRICE_TABLE_ID = "jp.residential_land_price_by_municipality";
export const BUILDING_COST_TABLE_IDS = {
  wood: "jp.residential_building_cost_wood",
  non_wood: "jp.residential_building_cost_non_wood",
} as const;
export const LOAN_RATE_IDS = {
  publicFixed: "jp.housing_finance_agency_base_rate",
  prime: "jp.short_term_prime_rate",
} as const;

/** 市区町村の場所コードから都道府県の場所コード（"JP-28214" → "JP-28"）。 */
export function prefectureOf(place: string): string {
  return place.slice(0, 5);
}

/** 住宅の値段（円）。 */
export interface HousePrice {
  readonly placeName: string;
  readonly prefectureName: string;
  /** 土地の1m²あたりの値段（円/m²）と、その種類 */
  readonly landPerM2: IndicatorValue;
  /** 建物の1m²あたりの値段（円/m²） */
  readonly buildingPerM2: IndicatorValue;
  readonly land: number;
  readonly building: number;
  readonly total: number;
  readonly kind: DataKind;
}

/**
 * ある年の市区町村の住宅地の平均価格（円/m²）。舞台の市は、主人公の影響による地価のずれ（D8）を反映する。
 * state はその年の状態か、前の年を終えた状態（ほかの年なら、ずれは分からないので反映しない）。
 */
export function landPriceAt(
  ctx: SimulationContext,
  place: string,
  year: number,
  state?: GameState,
): IndicatorValue | undefined {
  const price = placeSeriesAt(ctx, LAND_PRICE_TABLE_ID, place, year);
  if (price === undefined || state === undefined || !isInHomeTown(place, state.region.place)) {
    return price;
  }
  return shiftByPercent(price, offsetsInYear(ctx, state, year)?.land_price ?? 0);
}

/** 住宅の値段。データがない年・場所は、足りないデータの ID を返す。 */
export function housePrice(
  ctx: SimulationContext,
  year: number,
  purchase: HousePurchase,
  state?: GameState,
): HousePrice | { readonly missing: readonly string[] } {
  const landTable = placeTableById(ctx, LAND_PRICE_TABLE_ID);
  const buildingId = BUILDING_COST_TABLE_IDS[purchase.structure];
  const buildingTable = placeTableById(ctx, buildingId);
  const prefecture = prefectureOf(purchase.place);
  const landPerM2 = landPriceAt(ctx, purchase.place, year, state);
  const buildingPerM2 = placeSeriesAt(ctx, buildingId, prefecture, year);
  const missing = [
    ...(landPerM2 === undefined ? [`${LAND_PRICE_TABLE_ID}:${purchase.place}`] : []),
    ...(buildingPerM2 === undefined ? [`${buildingId}:${prefecture}`] : []),
  ];
  if (landPerM2 === undefined || buildingPerM2 === undefined) return { missing };
  const land = Math.round(landPerM2.value * purchase.landArea);
  const building = Math.round(buildingPerM2.value * purchase.floorArea);
  return {
    placeName: landTable?.places[purchase.place]?.name ?? purchase.place,
    prefectureName: buildingTable?.places[prefecture]?.name ?? prefecture,
    landPerM2,
    buildingPerM2,
    land,
    building,
    total: land + building,
    kind: combineKinds([landPerM2.kind, buildingPerM2.kind]),
  };
}

/** その年の住宅ローンの金利（%）。 */
export interface LoanRate {
  readonly value: number;
  readonly kind: DataKind;
  /** 使ったデータ・決まり */
  readonly basis: readonly string[];
}

/** 商品ごとの、その年の金利。データの最後の年より後は直近10年の平均が続く（標準シナリオ）。 */
export function loanRate(
  ctx: SimulationContext,
  product: LoanProduct,
  year: number,
  state?: GameState,
): LoanRate | undefined {
  if (product === "public_fixed") {
    const rate = indicatorAt(ctx, LOAN_RATE_IDS.publicFixed, year, "level", state);
    return rate === undefined
      ? undefined
      : { value: rate.value, kind: rate.kind, basis: [LOAN_RATE_IDS.publicFixed] };
  }
  const prime = indicatorAt(ctx, LOAN_RATE_IDS.prime, year, "level", state);
  return prime === undefined
    ? undefined
    : {
        value: prime.value + LIFE_PARAMS.housing.variableRateSpread,
        kind: prime.kind,
        basis: [LOAN_RATE_IDS.prime, "ゲームの決まり（上乗せ）"],
      };
}

/** 住宅ローン（状態に持つ。JSON にそのまま書き出せる値だけ）。 */
export interface HomeLoan {
  readonly product: LoanProduct;
  readonly principal: number;
  readonly startYear: number;
  readonly years: number;
  /** 年末の残高（円） */
  readonly balance: number;
  /** 残りの返済の回数（月） */
  readonly monthsLeft: number;
  /** 固定金利（%）。変動金利は null（毎年見直す） */
  readonly fixedRate: number | null;
  readonly fixedRateKind: DataKind | null;
}

/** 買った家（状態に持つ）。 */
export interface OwnedHome {
  readonly purchaseYear: number;
  readonly purchase: HousePurchase;
  readonly price: HousePrice;
  /** 住宅ローン控除の条件。制度データのない年に住み始めたときは null */
  readonly deduction: DeductionPlan | null;
}

/** 買う人の情報（前の年の年末の状態から）。 */
function buyerInfo(prev: ProtagonistState, year: number) {
  const age = year - prev.birthYear;
  return {
    age,
    funds: prev.housingFund + Math.max(0, prev.savings),
    lastYearGross: prev.incomeRecord?.year === year - 1 ? prev.incomeRecord.gross : null,
    married: prev.family.married,
    hasYoungChild: prev.family.childBirthYears.some((birth) => year - birth < 19),
  };
}

/** 住宅購入の見積もり（ズームイン画面と、エンジンの購入の判定で使う）。 */
export interface HouseQuote {
  readonly year: number;
  readonly purchase: HousePurchase;
  readonly price: HousePrice | null;
  readonly loanAmount: number;
  readonly rate: LoanRate | null;
  /** 1年目の返済額（円） */
  readonly firstYearPayment: number;
  /** 金利がずっと変わらないとしたときの総返済額・利息の合計（円） */
  readonly totalPayment: number;
  readonly totalInterest: number;
  /** 1年目の返済額 ÷ 前の年の年収（前の年に給与がなければ null） */
  readonly repaymentRatio: number | null;
  readonly deduction: DeductionPlan | null;
  /** 住宅ローン控除の見込み（年ごと。金利が変わらず、所得の要件を満たし、税額が足りるとしたとき） */
  readonly deductionByYear: readonly number[];
  readonly estimatedDeduction: number;
  /** 買えない理由（空なら買える） */
  readonly problems: readonly string[];
  /** 足りないデータ */
  readonly missing: readonly string[];
}

/**
 * 住宅購入の見積もり。state は前の年を処理し終えた状態（その年の初め）。
 * 頭金は住宅資金から先に使い、足りない分を貯金から出す。
 */
export function quoteHousePurchase(
  ctx: SimulationContext,
  state: GameState,
  year: number,
  purchase: HousePurchase,
): HouseQuote {
  const prev = state.protagonist;
  const buyer = buyerInfo(prev, year);
  const problems: string[] = [];
  const priced = housePrice(ctx, year, purchase, state);
  const price = "missing" in priced ? null : priced;
  const missing = "missing" in priced ? [...priced.missing] : [];
  if (price === null) problems.push("この年・この場所の住宅の値段のデータがない");

  const total = price?.total ?? 0;
  if (prev.home !== null) problems.push("すでに家を持っている（家の買い替えは入れていない）");
  if (purchase.downPayment > buyer.funds) {
    problems.push("頭金が、住宅資金と貯金の合計より多い");
  }
  if (price !== null && purchase.downPayment > total) {
    problems.push("頭金が、家の値段より多い");
  }
  const loanAmount = Math.max(0, total - purchase.downPayment);

  let rate: LoanRate | null = null;
  let firstYearPayment = 0;
  let totalPayment = 0;
  let totalInterest = 0;
  let repaymentRatio: number | null = null;
  let balances: number[] = [];
  if (loanAmount > 0) {
    rate = loanRate(ctx, purchase.loanProduct, year, state) ?? null;
    if (rate === null) {
      const id =
        purchase.loanProduct === "public_fixed" ? LOAN_RATE_IDS.publicFixed : LOAN_RATE_IDS.prime;
      missing.push(id);
      problems.push("この年のこの商品の金利のデータがない");
    } else {
      const schedule = fixedRateSchedule(loanAmount, rate.value, purchase.loanYears);
      firstYearPayment = schedule.years[0]?.payment ?? 0;
      totalPayment = schedule.totalPayment;
      totalInterest = schedule.totalInterest;
      balances = schedule.years.map((y) => y.endBalance);
      if (buyer.lastYearGross === null || buyer.lastYearGross <= 0) {
        problems.push("前の年に給与がないので、ローンを借りられない");
      } else {
        repaymentRatio = firstYearPayment / buyer.lastYearGross;
        if (repaymentRatio > LIFE_PARAMS.housing.maxRepaymentRatio) {
          problems.push(
            `1年目の返済額が前の年の年収の${Math.round(LIFE_PARAMS.housing.maxRepaymentRatio * 100)}%を超える（審査に通らない）`,
          );
        }
      }
    }
  }

  const rules = rulesOf(ctx);
  const deduction =
    price === null || loanAmount <= 0
      ? null
      : (planDeduction(rules, year, {
          houseType: purchase.houseType,
          floorArea: purchase.floorArea,
          landPrice: price.land,
          buildingPrice: price.building,
          publicLoan: purchase.loanProduct === "public_fixed" && year < 2007,
          age: buyer.age,
          married: buyer.married,
          hasYoungChild: buyer.hasYoungChild,
        }) ?? null);
  const deductionByYear =
    deduction === null
      ? []
      : balances
          .slice(0, deduction.years)
          .map((balance, i) => deductionForYear(rules, deduction, i + 1, balance, 0).item.amount);

  return {
    year,
    purchase,
    price,
    loanAmount,
    rate,
    firstYearPayment,
    totalPayment,
    totalInterest,
    repaymentRatio,
    deduction,
    deductionByYear,
    estimatedDeduction: deductionByYear.reduce((sum, amount) => sum + amount, 0),
    problems,
    missing,
  };
}

/** 購入の結果（状態の変化）。 */
export interface PurchaseResult {
  readonly home: OwnedHome;
  readonly loan: HomeLoan | null;
  readonly housingFund: number;
  readonly savings: number;
  readonly quote: HouseQuote;
}

/** 住宅を買う（その年の初めに買い、その年から住んで返済する）。買えない選択は入力の誤り。 */
export function purchaseHouse(
  ctx: SimulationContext,
  state: GameState,
  year: number,
  purchase: HousePurchase,
): PurchaseResult {
  const quote = quoteHousePurchase(ctx, state, year, purchase);
  if (quote.problems.length > 0 || quote.price === null) {
    throw new SimulationInputError(`${year}年の住宅購入はできません：${quote.problems.join("、")}`);
  }
  const prev = state.protagonist;
  const fromFund = Math.min(prev.housingFund, purchase.downPayment);
  const loan: HomeLoan | null =
    quote.loanAmount > 0 && quote.rate !== null
      ? {
          product: purchase.loanProduct,
          principal: quote.loanAmount,
          startYear: year,
          years: purchase.loanYears,
          balance: quote.loanAmount,
          monthsLeft: purchase.loanYears * 12,
          fixedRate: purchase.loanProduct === "public_fixed" ? quote.rate.value : null,
          fixedRateKind: purchase.loanProduct === "public_fixed" ? quote.rate.kind : null,
        }
      : null;
  return {
    home: { purchaseYear: year, purchase, price: quote.price, deduction: quote.deduction },
    loan,
    housingFund: prev.housingFund - fromFund,
    savings: prev.savings - (purchase.downPayment - fromFund),
    quote,
  };
}

/** 1年分の返済の結果。 */
export interface LoanYearResult {
  readonly rate: LoanRate | null;
  readonly repayment: MoneyItem;
  readonly interest: number;
  /** 年末の残高（円） */
  readonly endBalance: number;
  /** 返済した後のローン（返し終わったら null） */
  readonly loan: HomeLoan | null;
}

/** その年の返済。変動金利は、その年の金利で毎月の返済額を計算し直す。 */
export function loanYear(
  ctx: SimulationContext,
  loan: HomeLoan,
  year: number,
  state?: GameState,
): LoanYearResult {
  const rate: LoanRate | undefined =
    loan.fixedRate !== null
      ? {
          value: loan.fixedRate,
          kind: loan.fixedRateKind ?? "fact",
          basis: [LOAN_RATE_IDS.publicFixed],
        }
      : loanRate(ctx, loan.product, year, state);
  if (rate === undefined) {
    return {
      rate: null,
      repayment: { amount: 0, status: "no_data", basis: [LOAN_RATE_IDS.prime] },
      interest: 0,
      endBalance: loan.balance,
      loan,
    };
  }
  const result = repayYear(loan.balance, rate.value, loan.monthsLeft);
  const monthsLeft = Math.max(0, loan.monthsLeft - 12);
  return {
    rate,
    repayment: { amount: result.payment, status: "ok", kind: rate.kind, basis: [...rate.basis] },
    interest: result.interest,
    endBalance: result.endBalance,
    loan:
      result.endBalance <= 0 || monthsLeft === 0
        ? null
        : { ...loan, balance: result.endBalance, monthsLeft },
  };
}

/** 毎月の返済額（画面の表示用）。 */
export function monthlyPaymentOf(loan: HomeLoan, ratePercent: number): number {
  return Math.round(monthlyPayment(loan.balance, ratePercent, loan.monthsLeft));
}
