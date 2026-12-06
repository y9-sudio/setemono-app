import { z } from "zod";
import { IsoDateSchema, NonEmptyStringSchema, PlaceCodeSchema, SlugSchema } from "./common";
import { SourceRefSchema } from "./source";

/**
 * 累進表の1段（所得税の税率表など）。
 * upTo はこの段の上限（その値を含む）。最後の段は null（上限なし）。
 */
export const RateBracketSchema = z.strictObject({
  upTo: z.number().positive().nullable(),
  rate: z.number().min(0).max(1),
  /** 速算表の控除額など（任意） */
  deduction: z.number().min(0).optional(),
});
export type RateBracket = z.infer<typeof RateBracketSchema>;

export const RateBracketTableSchema = z
  .array(RateBracketSchema)
  .min(1)
  .superRefine((brackets, ctx) => {
    brackets.forEach((bracket, index) => {
      const isLast = index === brackets.length - 1;
      if (isLast !== (bracket.upTo === null)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "upTo"],
          message: "upTo が null（上限なし）なのは最後の段だけにしてください",
        });
      }
      const previous = index > 0 ? brackets[index - 1] : undefined;
      if (previous?.upTo != null && bracket.upTo !== null && bracket.upTo <= previous.upTo) {
        ctx.addIssue({
          code: "custom",
          path: [index, "upTo"],
          message: "累進表の upTo は昇順にしてください",
        });
      }
    });
  });

/**
 * 金額を求める区分表の1段（給与所得控除・基礎控除など）。
 * 入力の金額 x がこの段にあるとき、値は rate × x + amount。upTo の決まりは累進表と同じ。
 * 例：給与所得控除「180万円超360万円以下は 収入金額×30%＋8万円」→ { upTo: 3600000, rate: 0.3, amount: 80000 }
 */
export const AmountBracketSchema = z.strictObject({
  upTo: z.number().positive().nullable(),
  rate: z.number().min(0).max(1),
  amount: z.number(),
});
export type AmountBracket = z.infer<typeof AmountBracketSchema>;

export const AmountBracketTableSchema = z
  .array(AmountBracketSchema)
  .min(1)
  .superRefine((brackets, ctx) => {
    brackets.forEach((bracket, index) => {
      const isLast = index === brackets.length - 1;
      if (isLast !== (bracket.upTo === null)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "upTo"],
          message: "upTo が null（上限なし）なのは最後の段だけにしてください",
        });
      }
      const previous = index > 0 ? brackets[index - 1] : undefined;
      if (previous?.upTo != null && bracket.upTo !== null && bracket.upTo <= previous.upTo) {
        ctx.addIssue({
          code: "custom",
          path: [index, "upTo"],
          message: "区分表の upTo は昇順にしてください",
        });
      }
    });
  });

export const RuleParamValueSchema = z.union([
  z.number(),
  z.string(),
  z.boolean(),
  RateBracketTableSchema,
  AmountBracketTableSchema,
]);
export type RuleParamValue = z.infer<typeof RuleParamValueSchema>;

/** ある施行日から有効な制度の中身（1つの版）。 */
export const InstitutionRuleVersionSchema = z.strictObject({
  /** 施行日（YYYY-MM-DD）。この日から有効 */
  effectiveFrom: IsoDateSchema,
  /** 失効日（YYYY-MM-DD、この日を含まない）。省略時は次の版の施行日まで。制度の廃止に使う */
  effectiveUntil: IsoDateSchema.optional(),
  params: z.record(SlugSchema, RuleParamValueSchema),
  /** 制度は事実データなので出典が必須（ルール1） */
  sources: z.array(SourceRefSchema).min(1, "制度の版には出典が1件以上必要です（ルール1）"),
  note: NonEmptyStringSchema.optional(),
});
export type InstitutionRuleVersion = z.infer<typeof InstitutionRuleVersionSchema>;

export const InstitutionCategorySchema = z.enum([
  "tax",
  "social_insurance",
  "minimum_wage",
  "housing_loan",
  "housing_loan_deduction",
  "other",
]);
export type InstitutionCategory = z.infer<typeof InstitutionCategorySchema>;

/**
 * 年度別の制度ルール（CLAUDE.md 5.4）。施行日ごとの版を並べたテーブル。
 * 計算はかならず、そのゲーム内の年に有効な版で行う。
 */
export const InstitutionRuleTableSchema = z
  .strictObject({
    /** 例："jp.income_tax"、"jp-28.minimum_wage" */
    id: z
      .string()
      .regex(
        /^(?:world|[a-z]{2}(?:-[0-9a-z]+)*)\.[a-z0-9_]+$/,
        'IDは "jp.income_tax" のように「場所.制度名」で書いてください',
      ),
    place: PlaceCodeSchema,
    category: InstitutionCategorySchema,
    title: NonEmptyStringSchema,
    /** 各パラメータの単位（例：{ "basic_deduction": "円/年" }）。すべてのパラメータに必要（9章） */
    paramUnits: z.record(SlugSchema, NonEmptyStringSchema),
    versions: z.array(InstitutionRuleVersionSchema).min(1),
  })
  .superRefine((table, ctx) => {
    if (!table.id.startsWith(`${table.place.toLowerCase()}.`)) {
      ctx.addIssue({
        code: "custom",
        path: ["id"],
        message: `制度ID ${table.id} は場所 ${table.place} の小文字で始めてください`,
      });
    }

    table.versions.forEach((version, index) => {
      // ISO 日付（YYYY-MM-DD）は文字列の大小比較で前後を判定できる
      if (version.effectiveUntil !== undefined && version.effectiveUntil <= version.effectiveFrom) {
        ctx.addIssue({
          code: "custom",
          path: ["versions", index, "effectiveUntil"],
          message: "effectiveUntil は effectiveFrom より後にしてください",
        });
      }

      const previous = index > 0 ? table.versions[index - 1] : undefined;
      if (previous !== undefined) {
        if (version.effectiveFrom <= previous.effectiveFrom) {
          ctx.addIssue({
            code: "custom",
            path: ["versions", index, "effectiveFrom"],
            message: "versions は施行日の昇順に並べ、同じ施行日を重複させないでください",
          });
        } else if (
          previous.effectiveUntil !== undefined &&
          previous.effectiveUntil > version.effectiveFrom
        ) {
          ctx.addIssue({
            code: "custom",
            path: ["versions", index - 1, "effectiveUntil"],
            message: "版の有効期間が次の版と重なっています",
          });
        }
      }

      for (const name of Object.keys(version.params)) {
        if (!(name in table.paramUnits)) {
          ctx.addIssue({
            code: "custom",
            path: ["versions", index, "params", name],
            message: `パラメータ ${name} の単位が paramUnits にありません`,
          });
        }
      }
    });
  });
export type InstitutionRuleTable = z.infer<typeof InstitutionRuleTableSchema>;
