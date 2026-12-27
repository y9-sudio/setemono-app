import { z } from "zod";
import { NonEmptyStringSchema, PlaceCodeSchema, YearSchema } from "./common";
import { addDuplicateIssues } from "./refinements";
import { SourceRefSchema } from "./source";

/** 主人公の働きかけで動く、街の指標（D8）。 */
export const INFLUENCE_TARGETS = [
  "population",
  "retail_sales",
  "land_price",
  "child_share",
  "aging_rate",
] as const;
export const InfluenceTargetSchema = z.enum(INFLUENCE_TARGETS);
export type InfluenceTarget = z.infer<typeof InfluenceTargetSchema>;

export const INFLUENCE_TARGET_LABELS_JA: Readonly<Record<InfluenceTarget, string>> = {
  population: "人口・世帯数",
  retail_sales: "小売業の販売額",
  land_price: "住宅地の地価",
  child_share: "子どもの割合",
  aging_rate: "高齢化率",
};

const PeriodSchema = z
  .tuple([YearSchema, YearSchema])
  .refine(([start, end]) => start < end, { error: "期間は 始まり < 終わり にしてください" });

/** 1つの指標を動かせる範囲（史実・推計からのずれの上限）。 */
export const InfluenceLimitSchema = z.strictObject({
  target: InfluenceTargetSchema,
  /** % ＝ もとの値に対する割合、ポイント ＝ 割合の指標の差 */
  unit: z.enum(["%", "ポイント"]),
  /** 1年に動かせる大きさ */
  annual: z.number().positive(),
  annualPeriod: PeriodSchema,
  /** 累計で動かせる大きさ */
  cumulative: z.number().positive(),
  cumulativePeriod: PeriodSchema,
  cumulativeCity: NonEmptyStringSchema,
  sources: z.array(SourceRefSchema).min(1),
});
export type InfluenceLimit = z.infer<typeof InfluenceLimitSchema>;

/**
 * 主人公が街を動かせる範囲の上限（D8・ルール5）。周りの市どうしの実際の差から
 * scripts/build_influence_limits.py が計算する。
 */
export const InfluenceLimitsSchema = z
  .strictObject({
    id: z.string().regex(/^jp-\d{5}\.influence_limits$/),
    place: PlaceCodeSchema,
    title: NonEmptyStringSchema,
    cities: z.array(z.strictObject({ place: PlaceCodeSchema, name: NonEmptyStringSchema })).min(3),
    excluded: z.array(
      z.strictObject({
        place: PlaceCodeSchema,
        name: NonEmptyStringSchema,
        reason: NonEmptyStringSchema,
      }),
    ),
    limits: z.array(InfluenceLimitSchema).length(INFLUENCE_TARGETS.length),
    note: NonEmptyStringSchema,
  })
  .superRefine((data, ctx) => {
    addDuplicateIssues(
      data.limits.map((limit) => limit.target),
      ["limits"],
      "同じ指標の上限が重複しています",
      ctx,
    );
  });
export type InfluenceLimits = z.infer<typeof InfluenceLimitsSchema>;
