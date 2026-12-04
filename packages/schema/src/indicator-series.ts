import { z } from "zod";
import {
  DataKindSchema,
  IndicatorIdSchema,
  NonEmptyStringSchema,
  PlaceCodeSchema,
  YearSchema,
} from "./common";
import { SourceSchema } from "./source";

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

/** 指標の時系列（CLAUDE.md 5.2）。 */
export const IndicatorSeriesSchema = z
  .strictObject({
    id: IndicatorIdSchema,
    place: PlaceCodeSchema,
    /** 単位。円／千円、実質／名目、年平均／年末値などをはっきり書く（9章） */
    unit: NonEmptyStringSchema,
    points: z.array(SeriesPointSchema).min(1),
    sources: z.array(SourceSchema),
  })
  .superRefine((series, ctx) => {
    if (!series.id.startsWith(`${series.place.toLowerCase()}.`)) {
      ctx.addIssue({
        code: "custom",
        path: ["id"],
        message: `指標ID ${series.id} は場所 ${series.place} の小文字で始めてください`,
      });
    }

    // ルール1：史実の点を含む系列には出典が必要
    if (series.points.some((point) => point.kind === "fact") && series.sources.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["sources"],
        message: "fact の点を含む系列には出典が1件以上必要です（ルール1）",
      });
    }

    series.points.forEach((point, index) => {
      const previous = index > 0 ? series.points[index - 1] : undefined;
      if (previous === undefined) return;
      if (point.year <= previous.year) {
        ctx.addIssue({
          code: "custom",
          path: ["points", index, "year"],
          message: "points は年の昇順に並べ、同じ年を重複させないでください",
        });
      }
      if (KIND_ORDER[point.kind] < KIND_ORDER[previous.kind]) {
        ctx.addIssue({
          code: "custom",
          path: ["points", index, "kind"],
          message: "points の種類は fact → projection → extrapolation の順に並べてください",
        });
      }
    });
  });
export type IndicatorSeries = z.infer<typeof IndicatorSeriesSchema>;
