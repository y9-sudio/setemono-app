import { z } from "zod";
import { IndicatorIdSchema, LayerSchema, NonEmptyStringSchema } from "./common";
import { SourceRefSchema } from "./source";

/** 遅れ年数。負の値なら日本が先行（例：少子高齢化）。 */
export const LagYearsSchema = z
  .strictObject({
    estimate: z.number(),
    min: z.number(),
    max: z.number(),
  })
  .refine((lag) => lag.min <= lag.estimate && lag.estimate <= lag.max, {
    error: "遅れ年数は min ≤ estimate ≤ max にしてください",
  });
export type LagYears = z.infer<typeof LagYearsSchema>;

/** 波及ルール（CLAUDE.md 5.3、D11）。MVP ではアメリカ → 日本のみ。 */
export const SpilloverRuleSchema = z
  .strictObject({
    /** 例："us-jp.ecommerce_retail" */
    id: z
      .string()
      .regex(
        /^[a-z]{2}-[a-z]{2}\.[a-z0-9_]+$/,
        'IDは "us-jp.ecommerce_retail" の形式にしてください',
      ),
    /** 先行する国（将来は複数） */
    from: z.literal("US"),
    to: z.literal("JP"),
    /** 例："EC化率" */
    trend: NonEmptyStringSchema,
    lagYears: LagYearsSchema,
    /** 0〜1。どれだけ同じ形で届くか */
    strength: z.number().min(0).max(1),
    affects: z
      .array(
        z.strictObject({
          layer: LayerSchema,
          indicator: IndicatorIdSchema,
        }),
      )
      .min(1),
    /** 遅れを検証した根拠 */
    evidence: z.array(SourceRefSchema),
    /** 過去データで遅れを確認できたか（検証済みのものだけ有効にする：P2） */
    verified: z.boolean(),
  })
  .superRefine((rule, ctx) => {
    if (rule.verified && rule.evidence.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["evidence"],
        message: "verified が true の波及ルールには根拠（evidence）が1件以上必要です",
      });
    }
  });
export type SpilloverRule = z.infer<typeof SpilloverRuleSchema>;
