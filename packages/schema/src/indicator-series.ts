import { z } from "zod";
import {
  DataKindSchema,
  IndicatorIdSchema,
  NonEmptyStringSchema,
  PlaceCodeSchema,
  YearSchema,
} from "./common";
import { SourceRefSchema, requiresSources } from "./source";

/** 時系列の点が取りうる種類（ルール2）。並び順もこの順（史実 → 予測 → 延長）。 */
export const SeriesPointKindSchema = DataKindSchema.extract([
  "fact",
  "projection",
  "extrapolation",
]);
export type SeriesPointKind = z.infer<typeof SeriesPointKindSchema>;

const KIND_ORDER: Record<SeriesPointKind, number> = { fact: 0, projection: 1, extrapolation: 2 };

export const SeriesPointSchema = z.strictObject({
  year: YearSchema,
  value: z.number(),
  kind: SeriesPointKindSchema,
});
export type SeriesPoint = z.infer<typeof SeriesPointSchema>;

/** 時系列の点の並び（年の昇順・重複なし、種類は fact → projection → extrapolation の順）を確かめる。 */
export function addSeriesPointIssues(
  points: readonly SeriesPoint[],
  basePath: readonly (string | number)[],
  ctx: z.RefinementCtx,
): void {
  points.forEach((point, index) => {
    const previous = index > 0 ? points[index - 1] : undefined;
    if (previous === undefined) return;
    if (point.year <= previous.year) {
      ctx.addIssue({
        code: "custom",
        path: [...basePath, index, "year"],
        message: "points は年の昇順に並べ、同じ年を重複させないでください",
      });
    }
    if (KIND_ORDER[point.kind] < KIND_ORDER[previous.kind]) {
      ctx.addIssue({
        code: "custom",
        path: [...basePath, index, "kind"],
        message: "points の種類は fact → projection → extrapolation の順に並べてください",
      });
    }
  });
}

// ---------------------------------------------------------------------------
// 単位のメタデータ（P1 で承認された決定3、9章）
// ---------------------------------------------------------------------------

/** 1点が表す期間。暦年（1〜12月）か年度（4月〜翌3月。year は年度の始まる年）。 */
export const PeriodSchema = z.enum(["calendar_year", "fiscal_year"]);
export type Period = z.infer<typeof PeriodSchema>;

/**
 * 1点の値の作り方。
 * - annual_average: 年平均（月次・日次の平均）
 * - annual_flow: 1年間の合計や率（GDP、着工戸数、合計特殊出生率など）
 * - end_of_period: 期末の値（暦年なら12月末、年度なら3月末）
 * - point_in_time: 決まった基準日の値（referenceDate に MM-DD で書く。例：地価公示は "01-01"）
 */
export const AggregationSchema = z.enum([
  "annual_average",
  "annual_flow",
  "end_of_period",
  "point_in_time",
]);
export type Aggregation = z.infer<typeof AggregationSchema>;

/** 名目／実質。実質なら基準年が必要。物価の概念がない指標（人口・率など）は not_applicable。 */
export const PriceBasisSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("nominal") }),
  z.strictObject({
    kind: z.literal("real"),
    /** 実質化の基準年（例：2015年価格なら 2015） */
    baseYear: YearSchema,
  }),
  z.strictObject({ kind: z.literal("not_applicable") }),
]);
export type PriceBasis = z.infer<typeof PriceBasisSchema>;

/**
 * 指数の基準。期間は次のどれか。
 * - 年："2020"（2020年=100）
 * - 四半期："1991Q1"
 * - 月："2020-01"
 * - 複数年の平均："1982/1984"（1982〜1984年の平均=100）
 */
export const IndexBaseSchema = z.strictObject({
  period: z
    .string()
    .regex(
      /^\d{4}(?:Q[1-4]|-(?:0[1-9]|1[0-2])|\/\d{4})?$/,
      "基準期間は 2020、1991Q1、2020-01、1982/1984 の形式にしてください",
    ),
  value: z.number().positive(),
});
export type IndexBase = z.infer<typeof IndexBaseSchema>;

/** 月日（MM-DD）。 */
const MonthDaySchema = z
  .string()
  .regex(/^(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/, "基準日は MM-DD の形式にしてください");

/** 指標の時系列（CLAUDE.md 5.2）。 */
export const IndicatorSeriesSchema = z
  .strictObject({
    id: IndicatorIdSchema,
    place: PlaceCodeSchema,
    /** 画面に出す名前（例：完全失業率） */
    title: NonEmptyStringSchema,
    /** 単位（例："%"、"円/m²"、"戸"）。期間・集計・名目実質は下の項目で別に持つ（9章） */
    unit: NonEmptyStringSchema,
    period: PeriodSchema,
    aggregation: AggregationSchema,
    /** aggregation が point_in_time のときの基準日（MM-DD） */
    referenceDate: MonthDaySchema.optional(),
    priceBasis: PriceBasisSchema,
    /** 指数のときの基準 */
    indexBase: IndexBaseSchema.optional(),
    points: z.array(SeriesPointSchema).min(1),
    sources: z.array(SourceRefSchema),
    /** 定義・注意点（例：旧公定歩合であり現在の政策金利ではない、など） */
    note: NonEmptyStringSchema.optional(),
  })
  .superRefine((series, ctx) => {
    if (!series.id.startsWith(`${series.place.toLowerCase()}.`)) {
      ctx.addIssue({
        code: "custom",
        path: ["id"],
        message: `指標ID ${series.id} は場所 ${series.place} の小文字で始めてください`,
      });
    }

    // ルール1：史実と予測の点を含む系列には出典が必要
    if (series.points.some((point) => requiresSources(point.kind)) && series.sources.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["sources"],
        message: "fact・projection の点を含む系列には出典が1件以上必要です（ルール1）",
      });
    }

    if (series.aggregation === "point_in_time" && series.referenceDate === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["referenceDate"],
        message: "aggregation が point_in_time の系列には基準日（referenceDate）が必要です",
      });
    }
    if (series.aggregation !== "point_in_time" && series.referenceDate !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["referenceDate"],
        message: "referenceDate は aggregation が point_in_time のときだけ書いてください",
      });
    }

    addSeriesPointIssues(series.points, ["points"], ctx);
  });
export type IndicatorSeries = z.infer<typeof IndicatorSeriesSchema>;
