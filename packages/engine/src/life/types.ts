import type { Allocation, LifeCategory } from "@toki/schema";
import type { MoneyItem, Pay, PensionRecord, PreviousYearIncome } from "../rules/payroll";

/** 人生の段階。 */
export type LifeStage =
  "unborn" | "child" | "high_school" | "university" | "working" | "unemployed" | "retired";

export const LIFE_STAGE_LABELS_JA: Readonly<Record<LifeStage, string>> = {
  unborn: "生まれる前",
  child: "子ども",
  high_school: "高校生",
  university: "大学生",
  working: "働いている",
  unemployed: "失業中",
  retired: "引退",
};

/** 18歳で選んだ進路。 */
export type CareerPath = "undecided" | "university" | "work";

/** 最後に卒業した学校（賃金の表の学歴に対応する）。 */
export type EducationLevel = "none" | "high_school" | "university";

export const EDUCATION_LABELS_JA: Readonly<Record<EducationLevel, string>> = {
  none: "在学中",
  high_school: "高校卒",
  university: "大学卒",
};

/** 地域での立場（D8。経営者・開発業者の道は P5 以降）。 */
export type Position = "resident" | "neighborhood_officer" | "city_councilor";

export const POSITION_LABELS_JA: Readonly<Record<Position, string>> = {
  resident: "住民",
  neighborhood_officer: "自治会の役員",
  city_councilor: "市議会議員",
};

/** 住まい（住宅の購入は P5 のズームイン）。 */
export type HousingStatus = "with_parents" | "rent";

export const HOUSING_LABELS_JA: Readonly<Record<HousingStatus, string>> = {
  with_parents: "親と同居",
  rent: "賃貸",
};

/** 能力（0〜100 の点数。ゲームの決まり）。 */
export interface Abilities {
  readonly health: number;
  readonly study: number;
  readonly work: number;
  readonly influence: number;
}

export interface Family {
  readonly married: boolean;
  readonly marriedYear: number | null;
  readonly childBirthYears: readonly number[];
}

/** 7分類ごとの金額（円/年）。 */
export type CategoryAmounts = Readonly<Record<LifeCategory, number>>;

/** その年のお金の計算（円/年、名目）。 */
export interface YearMoney {
  /** 給与（仕事の力と、失業・病気で受け取れた割合をかけた後） */
  readonly pay: Pay;
  /** 給与の額面（status が no_data なら、賃金のデータがなく給与を計算できなかった） */
  readonly gross: MoneyItem;
  readonly employmentIncomeDeduction: MoneyItem;
  readonly basicDeduction: MoneyItem;
  readonly taxableIncome: number | null;
  readonly incomeTax: MoneyItem;
  readonly reconstructionSurtax: MoneyItem;
  readonly residentTax: MoneyItem;
  readonly welfarePension: MoneyItem;
  readonly healthInsurance: MoneyItem;
  readonly employmentInsurance: MoneyItem;
  readonly pensionBasic: MoneyItem;
  readonly pensionEarningsRelated: MoneyItem;
  /** 配偶者が家計に入れるお金（ゲームの決まり） */
  readonly spouseIncome: MoneyItem;
  /** 手取り ＝ 給与 − 税 − 社会保険料 ＋ 年金 ＋ 配偶者の収入 */
  readonly takeHome: number;
  /** 世帯の生活費 */
  readonly livingCost: MoneyItem;
  /** 生活費のほかにかかったお金（病気の治療など） */
  readonly extraCost: number;
  /** 手取り − 生活費 − ほかの出費。正なら配分どおりに使う（お金→貯金、住まい→住宅資金） */
  readonly surplus: number;
  readonly spending: CategoryAmounts;
  /** 制度データ・統計がなくて計算に入れられなかったもの（制度IDや指標ID） */
  readonly missing: readonly string[];
}

/** 主人公の状態。JSON にそのまま書き出せる値だけを持つ。 */
export interface ProtagonistState {
  readonly birthYear: number;
  /** その年に実際に使った資源配分。null は配分しない年（生まれる前・子ども） */
  readonly allocation: Allocation | null;
  /** その年の年齢（年末の満年齢。生まれた年は0歳）。生まれる前は null */
  readonly age: number | null;
  readonly stage: LifeStage;
  readonly path: CareerPath;
  readonly education: EducationLevel;
  readonly abilities: Abilities;
  readonly family: Family;
  readonly housing: HousingStatus;
  readonly position: Position;
  /** 貯金（円。負なら借金） */
  readonly savings: number;
  /** 住宅資金（円。住まいに配分したお金。P5 の住宅購入で使う） */
  readonly housingFund: number;
  readonly pension: PensionRecord;
  /** その年の所得の記録（翌年の住民税の計算に使う） */
  readonly incomeRecord: PreviousYearIncome | null;
  /** その年のお金の計算。お金の出入りのない年は null */
  readonly money: YearMoney | null;
}
