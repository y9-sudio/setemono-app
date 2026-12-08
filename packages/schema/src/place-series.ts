import { z } from "zod";
import { IndicatorIdSchema, NonEmptyStringSchema, PlaceCodeSchema } from "./common";
import {
  AggregationSchema,
  PeriodSchema,
  PriceBasisSchema,
  SeriesPointSchema,
  addSeriesPointIssues,
} from "./indicator-series";
import { SourceRefSchema, requiresSources } from "./source";

/** 場所ごとの時系列の1本（場所の名前と点）。 */
export const PlaceSeriesEntrySchema = z.strictObject({
  /** 画面に出す場所の名前（例："神戸市東灘区"） */
  name: NonEmptyStringSchema,
  /** その場所を含む上の区分の名前（例：都道府県名） */
  parent: NonEmptyStringSchema,
  points: z.array(SeriesPointSchema).min(1),
  note: NonEmptyStringSchema.optional(),
});
export type PlaceSeriesEntry = z.infer<typeof PlaceSeriesEntrySchema>;

/**
 * 同じ定義の時系列を、たくさんの場所について1つのファイルにまとめた表（P5）。
 * 例：関東・関西・九州の市区町村ごとの住宅地の平均価格。指標の時系列（5.2）を場所の数だけ
 * ファイルに分けると数百ファイルになるため、定義（単位・期間・集計・出典）を共通にしてまとめる。
 * 場所の時系列が1本しかないときは、ふつうの指標の時系列（IndicatorSeries）を使う。
 */
export const PlaceSeriesTableSchema = z
  .strictObject({
    id: IndicatorIdSchema,
    /** 表全体の場所（例："JP"） */
    place: PlaceCodeSchema,
    title: NonEmptyStringSchema,
    unit: NonEmptyStringSchema,
    period: PeriodSchema,
    aggregation: AggregationSchema,
    referenceDate: z
      .string()
      .regex(/^(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/, "基準日は MM-DD の形式にしてください")
      .optional(),
    priceBasis: PriceBasisSchema,
    /** 場所コード → 時系列。場所コードは表の place で始まること（例："JP-13101"） */
    places: z.record(PlaceCodeSchema, PlaceSeriesEntrySchema),
    sources: z.array(SourceRefSchema),
    note: NonEmptyStringSchema.optional(),
  })
  .superRefine((table, ctx) => {
    if (!table.id.startsWith(`${table.place.toLowerCase()}.`)) {
      ctx.addIssue({
        code: "custom",
        path: ["id"],
        message: `表のID ${table.id} は場所 ${table.place} の小文字で始めてください`,
      });
    }
    if (Object.keys(table.places).length === 0) {
      ctx.addIssue({ code: "custom", path: ["places"], message: "場所が1つもありません" });
    }
    if (table.aggregation === "point_in_time" && table.referenceDate === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["referenceDate"],
        message: "aggregation が point_in_time の表には基準日（referenceDate）が必要です",
      });
    }
    if (table.aggregation !== "point_in_time" && table.referenceDate !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["referenceDate"],
        message: "referenceDate は aggregation が point_in_time のときだけ書いてください",
      });
    }
    let needsSources = false;
    for (const [code, entry] of Object.entries(table.places)) {
      if (!code.startsWith(`${table.place}-`)) {
        ctx.addIssue({
          code: "custom",
          path: ["places", code],
          message: `場所コード ${code} は表の場所 ${table.place} の下の場所にしてください`,
        });
      }
      addSeriesPointIssues(entry.points, ["places", code, "points"], ctx);
      if (entry.points.some((point) => requiresSources(point.kind))) needsSources = true;
    }
    // ルール1：史実と予測の点を含む表には出典が必要
    if (needsSources && table.sources.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["sources"],
        message: "fact・projection の点を含む表には出典が1件以上必要です（ルール1）",
      });
    }
  });
export type PlaceSeriesTable = z.infer<typeof PlaceSeriesTableSchema>;
