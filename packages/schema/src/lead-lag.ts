import { z } from "zod";
import { IndicatorIdSchema, NonEmptyStringSchema, YearSchema } from "./common";
import { SourceRefSchema } from "./source";
import { LagYearsSchema } from "./spillover-rule";

/**
 * 日本と、中国・韓国・ドイツの「先行・遅れ」（P19。data/comparisons/lead_lag.json）。
 * 比べて学ぶための値で、波及ルール（SpilloverRule）と違い、日本の計算には使わない。
 */
export const LeadLagSchema = z
  .strictObject({
    country: z.enum(["CN", "KR", "DE"]),
    /** 例："高齢化率" */
    trend: NonEmptyStringSchema,
    japanIndicator: IndicatorIdSchema,
    otherIndicator: IndicatorIdSchema,
    /** 正なら相手の国が先行、負なら日本が先行 */
    lagYears: LagYearsSchema,
    /** 当てはまりの良さ（決定係数。0〜1） */
    fit: z.number().min(0).max(1),
    comparedYears: z.strictObject({ from: YearSchema, to: YearSchema }),
    /** 波及ルールと同じ基準で、遅れを確かめられたか */
    verified: z.boolean(),
    sources: z.array(SourceRefSchema).min(1),
  })
  .refine(
    (item) =>
      item.japanIndicator.startsWith("jp.") &&
      item.otherIndicator ===
        item.japanIndicator.replace(/^jp\./, `${item.country.toLowerCase()}.`),
    { error: "日本と相手の国の、同じ名前の指標を比べてください" },
  );
export type LeadLag = z.infer<typeof LeadLagSchema>;

export const LeadLagListSchema = z.strictObject({ items: z.array(LeadLagSchema).min(1) });
