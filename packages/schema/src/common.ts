import { z } from "zod";

// ---------------------------------------------------------------------------
// 年・日付
// ---------------------------------------------------------------------------

/**
 * データとして受け入れる年の範囲（入力ミスを弾くためのサニティチェック）。
 * 前史データは1900年頃から（D4）なので下限には余裕を持たせる。上限は予測の上限2100年（D4）。
 */
export const YEAR_MIN = 1800;
export const YEAR_MAX = 2100;

export const YearSchema = z.int().min(YEAR_MIN).max(YEAR_MAX);

/** "1995" / "1995-01" / "1995-01-17" のいずれか。 */
export interface PartialDate {
  readonly year: number;
  readonly month?: number;
  readonly day?: number;
}

const PARTIAL_DATE_PATTERN = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

/**
 * ISO 形式の（部分）日付を解析する。暦として存在しない日付は null。
 * Date オブジェクトは使わない（タイムゾーンや実行環境に結果を左右させないため）。
 */
export function parsePartialDate(value: string): PartialDate | null {
  const match = PARTIAL_DATE_PATTERN.exec(value);
  if (match === null) return null;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  if (monthText === undefined) return { year };
  const month = Number(monthText);
  if (month < 1 || month > 12) return null;
  if (dayText === undefined) return { year, month };
  const day = Number(dayText);
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

/** 部分日付から年を取り出す。形式が正しくなければ例外。 */
export function yearOf(value: string): number {
  const parsed = parsePartialDate(value);
  if (parsed === null) throw new Error(`日付の形式が正しくありません: ${value}`);
  return parsed.year;
}

function isYearInRange(year: number): boolean {
  return year >= YEAR_MIN && year <= YEAR_MAX;
}

/** 出来事の日付。年だけなら "1995"、月までなら "1995-01"、日までなら "1995-01-17"。 */
export const PartialDateSchema = z.string().refine((value) => {
  const parsed = parsePartialDate(value);
  return parsed !== null && isYearInRange(parsed.year);
}, `日付は YYYY / YYYY-MM / YYYY-MM-DD 形式の実在する日付（${YEAR_MIN}〜${YEAR_MAX}年）にしてください`);

/** 完全な ISO 日付（YYYY-MM-DD）。取得日・施行日などに使う。 */
export const IsoDateSchema = z.string().refine((value) => {
  const parsed = parsePartialDate(value);
  return parsed?.day !== undefined && isYearInRange(parsed.year);
}, "日付は YYYY-MM-DD 形式の実在する日付にしてください");

// ---------------------------------------------------------------------------
// 区分
// ---------------------------------------------------------------------------

/** 歴史データの4層（D2）：世界／国／地域（都道府県・都市圏）／市町村・街区 */
export const LayerSchema = z.enum(["world", "country", "region", "local"]);
export type Layer = z.infer<typeof LayerSchema>;

/**
 * データの種類（ルール2）。データとUIの両方でこの区別を保つ。
 * - fact: 史実
 * - projection: 公式推計にもとづく予測
 * - extrapolation: 推計の期間外を延長したもの
 * - scenario: シナリオ上の仮定
 * - counterfactual: 改変世界
 */
export const DataKindSchema = z.enum([
  "fact",
  "projection",
  "extrapolation",
  "scenario",
  "counterfactual",
]);
export type DataKind = z.infer<typeof DataKindSchema>;

/** 画面に出すデータの種類の名前（ルール2：UI でも区別して表示する）。 */
export const DATA_KIND_LABELS_JA: Readonly<Record<DataKind, string>> = {
  fact: "史実",
  projection: "公式推計",
  extrapolation: "推計の期間外を延長",
  scenario: "シナリオ",
  counterfactual: "改変世界",
};

/** データの整備状況。todo は出典や内容の確認が済んでいないもの（ゲームでは使わない）。 */
export const DataStatusSchema = z.enum(["ok", "todo"]);
export type DataStatus = z.infer<typeof DataStatusSchema>;

// ---------------------------------------------------------------------------
// 場所・ID
// ---------------------------------------------------------------------------

/**
 * 場所コード。
 * - 世界: "WORLD"
 * - 国: ISO 3166-1 alpha-2（"JP"、"US"）
 * - 地域・市町村・街区: 国コードにハイフンで続ける（"JP-28"＝兵庫県、"JP-28214"＝宝塚市）
 */
export const PlaceCodeSchema = z
  .string()
  .regex(
    /^(?:WORLD|[A-Z]{2}(?:-[0-9A-Za-z]+)*)$/,
    '場所コードは "WORLD"、"JP"、"JP-28214" のような形式にしてください',
  );

/** 層と場所コードが食い違っていないか（例：layer が country なのに市町村コード）。 */
export function isPlaceConsistentWithLayer(layer: Layer, place: string): boolean {
  switch (layer) {
    case "world":
      return place === "WORLD";
    case "country":
      return /^[A-Z]{2}$/.test(place);
    case "region":
    case "local":
      return /^[A-Z]{2}-/.test(place);
  }
}

/** 小文字・数字・ハイフンの識別子（例："jp-1995-hanshin-earthquake"）。 */
export const SlugSchema = z
  .string()
  .regex(
    /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/,
    "IDは小文字英数字・ハイフン・アンダースコアで書いてください",
  );

/** 指標ID（"<場所コードの小文字>.<指標名>"）。例："jp.cpi"、"us.policy_rate"、"jp-28214.population" */
export const IndicatorIdSchema = z
  .string()
  .regex(
    /^(?:world|[a-z]{2}(?:-[0-9a-z]+)*)(?:\.[a-z0-9_]+)+$/,
    '指標IDは "jp.cpi" や "jp-28214.population" のように「場所.指標名」で書いてください',
  );

/** 空白だけではない文字列。 */
export const NonEmptyStringSchema = z.string().regex(/\S/, "空にできません");
