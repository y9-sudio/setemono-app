import type { Allocation, LifeCategory, TownAction } from "@toki/schema";
import type { MoneyItem, Pay, PensionRecord, PreviousYearIncome } from "../rules/payroll";
import type { HomeLoan, LoanRate, OwnedHome } from "./housing";
import type { JobApplicationResult, JobPosition } from "./jobs";

/** 人生の段階。 */
export type LifeStage =
  | "unborn"
  | "child"
  | "high_school"
  | "university"
  | "working"
  | "unemployed"
  | "retired"
  | "deceased";

export const LIFE_STAGE_LABELS_JA: Readonly<Record<LifeStage, string>> = {
  unborn: "生まれる前",
  child: "子ども",
  high_school: "高校生",
  university: "大学生",
  working: "働いている",
  unemployed: "失業中",
  retired: "引退",
  deceased: "亡くなった後",
};

/** 15歳・18歳で選んだ進路（15歳で働き始めた人も work）。 */
export type CareerPath = "undecided" | "university" | "work";

/** 最後に卒業した学校（賃金の表の学歴に対応する）。 */
export type EducationLevel = "none" | "junior_high" | "high_school" | "university";

export const EDUCATION_LABELS_JA: Readonly<Record<EducationLevel, string>> = {
  none: "在学中",
  junior_high: "中学卒",
  high_school: "高校卒",
  university: "大学卒",
};

/** 地域での立場（D8）。商売の立場（BusinessType）とは別に持ち、両方あることもある。 */
export type Position = "resident" | "neighborhood_officer" | "city_councilor" | "mayor";

export const POSITION_LABELS_JA: Readonly<Record<Position, string>> = {
  resident: "住民",
  neighborhood_officer: "自治会の役員",
  city_councilor: "市議会議員",
  mayor: "市長",
};

/** 商売の立場（D8）。商店主 → 経営者 → 開発業者と進む。 */
export type BusinessType = "shop_owner" | "executive" | "developer";

export const BUSINESS_LABELS_JA: Readonly<Record<BusinessType, string>> = {
  shop_owner: "商店主",
  executive: "経営者",
  developer: "開発業者",
};

export interface Business {
  readonly type: BusinessType;
  /** この立場になった年 */
  readonly since: number;
}

/** 住まい（own：住宅購入のズームインで家を買った。P5）。 */
export type HousingStatus = "with_parents" | "rent" | "own";

export const HOUSING_LABELS_JA: Readonly<Record<HousingStatus, string>> = {
  with_parents: "親と同居",
  rent: "賃貸",
  own: "持ち家",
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
  /** 所得税（住宅ローン控除を引いた後） */
  readonly incomeTax: MoneyItem;
  readonly reconstructionSurtax: MoneyItem;
  /** 住民税の所得割（前の年の住宅ローン控除の繰り越しを引いた後） */
  readonly residentTax: MoneyItem;
  /** 住宅ローン控除の、その年の控除額（所得税から引ける上限） */
  readonly housingLoanDeduction: MoneyItem;
  /** 住宅ローン控除のうち、所得税から実際に引いた額 */
  readonly housingLoanTaxCredit: number;
  /** 前の年の住宅ローン控除のうち、この年の住民税から引いた額 */
  readonly housingLoanResidentCredit: number;
  /** 住宅ローンの返済額（利息＋元金） */
  readonly loanRepayment: MoneyItem;
  /** 返済額のうち利息 */
  readonly loanInterest: number;
  /** その年のローンの金利 */
  readonly loanRate: LoanRate | null;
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
  /** 手取り − 生活費 − ほかの出費 − ローンの返済。正なら配分どおりに使う（お金→貯金、住まい→住宅資金） */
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
  /** その年の年齢（年末の満年齢。生まれた年は0歳）。生まれる前と、亡くなった次の年からは null */
  readonly age: number | null;
  /** 亡くなった年（その年の暮らしを終えたあとに亡くなる）。生きている間は null */
  readonly deathYear: number | null;
  readonly stage: LifeStage;
  readonly path: CareerPath;
  readonly education: EducationLevel;
  readonly abilities: Abilities;
  readonly family: Family;
  readonly housing: HousingStatus;
  readonly position: Position;
  /** 市長になった年（市長でなければ null）。4年ごとの選挙の年を数える */
  readonly mayorSince: number | null;
  /** 商売の立場。していなければ null */
  readonly business: Business | null;
  /** 街への働きかけ（D8）。選んだ年から毎年続く */
  readonly townAction: TownAction;
  /** 貯金（円。負なら借金） */
  readonly savings: number;
  /** 住宅資金（円。住まいに配分したお金。住宅購入の頭金に使う） */
  readonly housingFund: number;
  /** 買った家（P5）。買っていなければ null */
  readonly home: OwnedHome | null;
  /** 住宅ローン（年末の残高など）。借りていない・返し終わったら null */
  readonly loan: HomeLoan | null;
  /** 勤め先（P5 の就職のズームインで採用された企業規模・雇用形態）。null は統計の平均の働き方 */
  readonly job: JobPosition | null;
  /** その年の就職の応募の結果。応募しなかった年は null */
  readonly jobApplication: JobApplicationResult | null;
  readonly pension: PensionRecord;
  /** その年の所得の記録（翌年の住民税の計算に使う） */
  readonly incomeRecord: PreviousYearIncome | null;
  /** その年のお金の計算。お金の出入りのない年は null */
  readonly money: YearMoney | null;
}
