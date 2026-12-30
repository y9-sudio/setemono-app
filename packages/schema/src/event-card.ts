import { z } from "zod";
import {
  DataKindSchema,
  DataStatusSchema,
  IndicatorIdSchema,
  isPlaceConsistentWithLayer,
  LayerSchema,
  NonEmptyStringSchema,
  PartialDateSchema,
  PlaceCodeSchema,
  SlugSchema,
} from "./common";
import { SourceRefSchema, requiresSources } from "./source";
import { addDuplicateIssues } from "./refinements";

/**
 * 指標への影響（暫定。適用の仕方は P2 のマクロモデルと合わせて確定する）。
 * - add: 値に足す / multiply: 値に掛ける / set: 値を置き換える
 */
export const EffectSchema = z.strictObject({
  indicator: IndicatorIdSchema,
  op: z.enum(["add", "multiply", "set"]),
  value: z.number(),
  /** 影響が続く年数（省略時は1年） */
  durationYears: z.int().min(1).optional(),
});
export type Effect = z.infer<typeof EffectSchema>;

export const ChoiceOptionSchema = z.strictObject({
  id: SlugSchema,
  label: NonEmptyStringSchema,
  description: NonEmptyStringSchema.optional(),
  effects: z.array(EffectSchema).optional(),
});
export type ChoiceOption = z.infer<typeof ChoiceOptionSchema>;

/** 割り込みイベントのとき、その場で選べる選択肢（暫定。P4 で主人公への影響を足す）。 */
export const ChoiceSetSchema = z
  .strictObject({
    prompt: NonEmptyStringSchema,
    options: z.array(ChoiceOptionSchema).min(2),
  })
  .superRefine((set, ctx) => {
    addDuplicateIssues(
      set.options.map((option) => option.id),
      ["options"],
      "選択肢のIDが重複しています",
      ctx,
    );
  });
export type ChoiceSet = z.infer<typeof ChoiceSetSchema>;

/** 事実カードの分類（P22）。industry：街の産業と仕事の出来事（工場の進出と閉鎖、産業の移り変わり）。 */
export const EVENT_TOPICS = ["industry"] as const;
export const EventTopicSchema = z.enum(EVENT_TOPICS);
export type EventTopic = z.infer<typeof EventTopicSchema>;

/** 事実カード（CLAUDE.md 5.1）。 */
export const EventCardSchema = z
  .strictObject({
    id: SlugSchema,
    date: PartialDateSchema,
    layer: LayerSchema,
    place: PlaceCodeSchema,
    kind: DataKindSchema,
    title: NonEmptyStringSchema,
    /** 短い解説（自分の言葉で書く。引用は最小限） */
    summary: NonEmptyStringSchema,
    /** 分類（P22）。付いていないカードも多い */
    topics: z.array(EventTopicSchema).min(1).optional(),
    effects: z.array(EffectSchema),
    choices: ChoiceSetSchema.optional(),
    sources: z.array(SourceRefSchema),
    status: DataStatusSchema,
  })
  .superRefine((card, ctx) => {
    addDuplicateIssues(card.topics ?? [], ["topics"], "分類が重複しています", ctx);
    // ルール1：出典のない事実は入れない。予測（projection）も出典が必須（P1 で承認された決定1）
    if (requiresSources(card.kind) && card.sources.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["sources"],
        message: `kind が ${card.kind} の事実カードには出典が1件以上必要です（ルール1）`,
      });
    }
    if (!isPlaceConsistentWithLayer(card.layer, card.place)) {
      ctx.addIssue({
        code: "custom",
        path: ["place"],
        message: `場所コード ${card.place} は層 ${card.layer} と合いません`,
      });
    }
  });
export type EventCard = z.infer<typeof EventCardSchema>;
