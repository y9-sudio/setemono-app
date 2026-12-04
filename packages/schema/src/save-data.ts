import { z } from "zod";
import { NonEmptyStringSchema, PlaceCodeSchema, SlugSchema, YearSchema } from "./common";
import { addDuplicateIssues } from "./refinements";

// ---------------------------------------------------------------------------
// 期間の上限（D4）
// ---------------------------------------------------------------------------

/** 設計上の範囲（D4）。 */
export const DESIGN_LIMITS = {
  birthYearMin: 1920,
  birthYearMax: 2030,
  simulationYearMax: 2100,
} as const;

/** MVP の範囲（D4）。画面やゲーム設定で使う。 */
export const MVP_LIMITS = {
  birthYearMin: 1960,
  birthYearMax: 2000,
  /** 史実再現テストの起点（ルール4） */
  startYear: 1960,
  endYearMax: 2060,
} as const;

// ---------------------------------------------------------------------------
// 年ターンの資源配分（D5・D6）
// ---------------------------------------------------------------------------

/** 選択の7分類（D6）。 */
export const LIFE_CATEGORIES = [
  "housing",
  "learning",
  "work",
  "family",
  "finance",
  "health",
  "community",
] as const;
export type LifeCategory = (typeof LIFE_CATEGORIES)[number];

export const LIFE_CATEGORY_LABELS_JA: Readonly<Record<LifeCategory, string>> = {
  housing: "住まい",
  learning: "教育・学び",
  work: "仕事",
  family: "家族",
  finance: "お金",
  health: "健康・暮らし",
  community: "地域への関わり",
};

/** 年ターンで配分する資源（D5）。 */
export const RESOURCES = ["time", "money", "stamina"] as const;
export type Resource = (typeof RESOURCES)[number];

export const RESOURCE_LABELS_JA: Readonly<Record<Resource, string>> = {
  time: "時間",
  money: "お金",
  stamina: "体力",
};

/** 配分の合計（パーセント）。整数で持ち、浮動小数の誤差が再現性に入り込まないようにする。 */
export const ALLOCATION_TOTAL = 100;

const ShareSchema = z.int().min(0).max(ALLOCATION_TOTAL);

/** 1つの資源を7分類にどう割り振るか（整数のパーセント、合計100）。 */
export const CategorySharesSchema = z
  .strictObject({
    housing: ShareSchema,
    learning: ShareSchema,
    work: ShareSchema,
    family: ShareSchema,
    finance: ShareSchema,
    health: ShareSchema,
    community: ShareSchema,
  })
  .refine(
    (shares) =>
      LIFE_CATEGORIES.reduce((sum, category) => sum + shares[category], 0) === ALLOCATION_TOTAL,
    { error: `配分の合計は ${ALLOCATION_TOTAL} にしてください` },
  );
export type CategoryShares = z.infer<typeof CategorySharesSchema>;

export const AllocationSchema = z.strictObject({
  time: CategorySharesSchema,
  money: CategorySharesSchema,
  stamina: CategorySharesSchema,
});
export type Allocation = z.infer<typeof AllocationSchema>;

// ---------------------------------------------------------------------------
// 選択の履歴
// ---------------------------------------------------------------------------

/** 割り込みイベントで選んだ選択肢。 */
export const EventResponseSchema = z.strictObject({
  eventId: SlugSchema,
  optionId: SlugSchema,
});
export type EventResponse = z.infer<typeof EventResponseSchema>;

/** ある年に主人公が行った選択。何も記録がない年は「何もしない（既定の行動）」。 */
export const TurnChoiceSchema = z
  .strictObject({
    year: YearSchema,
    allocation: AllocationSchema.optional(),
    eventResponses: z.array(EventResponseSchema).optional(),
  })
  .superRefine((choice, ctx) => {
    if (choice.allocation === undefined && (choice.eventResponses ?? []).length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "allocation か eventResponses のどちらかが必要です（何もしない年は記録しない）",
      });
    }
    addDuplicateIssues(
      (choice.eventResponses ?? []).map((response) => response.eventId),
      ["eventResponses"],
      "同じイベントへの回答が重複しています",
      ctx,
    );
  });
export type TurnChoice = z.infer<typeof TurnChoiceSchema>;

// ---------------------------------------------------------------------------
// 初期条件とセーブデータ（CLAUDE.md 5.5）
// ---------------------------------------------------------------------------

/** 史実モード／改変世界モード（D12）。 */
export const GameModeSchema = z.enum(["historical", "counterfactual"]);
export type GameMode = z.infer<typeof GameModeSchema>;

/** 未来シナリオ（D4）：楽観・標準・悲観。 */
export const FutureScenarioSchema = z.enum(["optimistic", "standard", "pessimistic"]);
export type FutureScenario = z.infer<typeof FutureScenarioSchema>;

export const InitialConditionsSchema = z
  .strictObject({
    mode: GameModeSchema,
    futureScenario: FutureScenarioSchema,
    birthYear: z.int().min(DESIGN_LIMITS.birthYearMin).max(DESIGN_LIMITS.birthYearMax),
    /** 主人公が暮らす場所（例："JP-28214" 宝塚市） */
    homePlace: PlaceCodeSchema.refine((place) => /^[A-Z]{2}-/.test(place), {
      error: "homePlace には地域・市町村の場所コード（例：JP-28214）を指定してください",
    }),
    /** シミュレーションを始める年（この年の年ターンから処理する） */
    startYear: YearSchema,
    /** シミュレーションを終える年（この年の年ターンまで処理する） */
    endYear: YearSchema.max(DESIGN_LIMITS.simulationYearMax),
  })
  .refine((initial) => initial.startYear <= initial.endYear, {
    error: "startYear は endYear 以前にしてください",
    path: ["startYear"],
  });
export type InitialConditions = z.infer<typeof InitialConditionsSchema>;

/** 乱数のシード（32ビット符号なし整数）。 */
export const SeedSchema = z.int().min(0).max(0xffff_ffff);

/**
 * セーブデータ（CLAUDE.md 5.5）。状態のスナップショットではなく
 * 「初期条件＋シード＋選択の履歴」として保存し、読み込むときに再計算する。
 *
 * engineVersion と dataVersion は、再計算したときに同じ結果になることを確かめるための記録。
 * エンジンやデータが変わると、同じ履歴でも結果が変わりうる。
 */
export const SaveDataSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    engineVersion: NonEmptyStringSchema,
    dataVersion: NonEmptyStringSchema,
    initial: InitialConditionsSchema,
    seed: SeedSchema,
    choices: z.array(TurnChoiceSchema),
  })
  .superRefine((save, ctx) => {
    save.choices.forEach((choice, index) => {
      const previous = index > 0 ? save.choices[index - 1] : undefined;
      if (previous !== undefined && choice.year <= previous.year) {
        ctx.addIssue({
          code: "custom",
          path: ["choices", index, "year"],
          message: "choices は年の昇順に並べ、同じ年を重複させないでください",
        });
      }
      if (choice.year < save.initial.startYear || choice.year > save.initial.endYear) {
        ctx.addIssue({
          code: "custom",
          path: ["choices", index, "year"],
          message: "選択の年がシミュレーションの期間外です",
        });
      }
    });
  });
export type SaveData = z.infer<typeof SaveDataSchema>;
