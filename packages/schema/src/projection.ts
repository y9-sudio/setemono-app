import { z } from "zod";
import { IndicatorIdSchema, NonEmptyStringSchema, SlugSchema, YearSchema } from "./common";
import { IndicatorSeriesSchema } from "./indicator-series";

// ---------------------------------------------------------------------------
// 公式の将来推計（P7）。scripts/build_projections.py が data/<…>/projections/ に書き出す
// ---------------------------------------------------------------------------

/** 将来推計の種類（社人研の出生の仮定：高位・中位・低位。国連の推計も同じ呼び方）。 */
export const PROJECTION_VARIANTS = ["high", "medium", "low"] as const;
export const ProjectionVariantSchema = z.enum(PROJECTION_VARIANTS);
export type ProjectionVariant = z.infer<typeof ProjectionVariantSchema>;

export const PROJECTION_VARIANT_LABELS_JA: Readonly<Record<ProjectionVariant, string>> = {
  high: "高位",
  medium: "中位",
  low: "低位",
};

/**
 * 指標（baseIndicator）の、ある推計（variant）の未来の値。
 * 点の種類は projection（公式の推計）か extrapolation（推計の期間外をゲームで延ばした値）だけ（ルール2）。
 * series.id は「<baseIndicator>.proj_<variant>」。
 */
export const ProjectionSeriesSchema = z
  .strictObject({
    baseIndicator: IndicatorIdSchema,
    variant: ProjectionVariantSchema,
    series: IndicatorSeriesSchema,
  })
  .superRefine((projection, ctx) => {
    const expected = `${projection.baseIndicator}.proj_${projection.variant}`;
    if (projection.series.id !== expected) {
      ctx.addIssue({
        code: "custom",
        path: ["series", "id"],
        message: `将来推計の ID は ${expected} にしてください`,
      });
    }
    projection.series.points.forEach((point, index) => {
      if (point.kind !== "projection" && point.kind !== "extrapolation") {
        ctx.addIssue({
          code: "custom",
          path: ["series", "points", index, "kind"],
          message: "将来推計の点の種類は projection か extrapolation にしてください",
        });
      }
    });
  });
export type ProjectionSeries = z.infer<typeof ProjectionSeriesSchema>;

// ---------------------------------------------------------------------------
// 未来シナリオ（D4：楽観・標準・悲観）。data/scenarios/<id>.json
// ---------------------------------------------------------------------------

/** 未来シナリオ（D4）：楽観・標準・悲観。 */
export const FutureScenarioSchema = z.enum(["optimistic", "standard", "pessimistic"]);
export type FutureScenario = z.infer<typeof FutureScenarioSchema>;

export const FUTURE_SCENARIO_LABELS_JA: Readonly<Record<FutureScenario, string>> = {
  optimistic: "楽観",
  standard: "標準",
  pessimistic: "悲観",
};

/**
 * 未来シナリオ。人口はどの公式推計を使うか、経済（マクロモデル）はどんな仮定を置くか。
 * どれもゲームのシナリオ上の仮定で、公式の見通しではない（種類は scenario。ルール2）。
 */
export const ScenarioDefinitionSchema = z.strictObject({
  id: FutureScenarioSchema,
  title: NonEmptyStringSchema,
  kind: z.literal("scenario"),
  summary: NonEmptyStringSchema,
  /** 人口の推計の種類（日本：社人研の出生の仮定、アメリカ：国連の推計）。中国・韓国・ドイツはいつも国連の中位 */
  population: z.strictObject({ JP: ProjectionVariantSchema, US: ProjectionVariantSchema }),
  macro: z.strictObject({
    /** 生産年齢人口1人あたりの生産性の伸びに足す幅（%ポイント/年）。日本は追いつきの式の結果に足す */
    productivityShift: z.strictObject({
      JP: z.number().min(-2).max(2),
      US: z.number().min(-2).max(2),
    }),
    /** 政策金利：毎年、中立の金利（中立の実質金利＋期待物価上昇率）との差を adjustment の割合だけ縮める */
    policyRate: z.strictObject({
      adjustment: z.number().min(0).max(1),
      /** 下限（%）。ゼロ金利の制約 */
      floor: z.number().min(-1).max(5),
    }),
    /** 円ドル相場：最後の実績から reachYear にかけて target（円/ドル）へ一定の率で動き、その後は横ばい */
    usdJpy: z.strictObject({ target: z.number().positive(), reachYear: YearSchema }),
    /** 原油価格（ドル建て、名目）の毎年の変化率（%） */
    oilPrice: z.strictObject({ annualChange: z.number().min(-10).max(10) }),
    /** 長い目で見た物価上昇率の水準（%）。未来の期待物価上昇率が少しずつ近づく先 */
    inflationAnchor: z.strictObject({
      JP: z.number().min(-2).max(10),
      US: z.number().min(-2).max(10),
      CN: z.number().min(-2).max(10),
      KR: z.number().min(-2).max(10),
      DE: z.number().min(-2).max(10),
    }),
  }),
  /** 仮定の説明（画面に出す） */
  assumptions: z.array(NonEmptyStringSchema).min(1),
});
export type ScenarioDefinition = z.infer<typeof ScenarioDefinitionSchema>;

// ---------------------------------------------------------------------------
// 改変世界モードの分岐点（D12）。data/scenarios/branch_points.json
// ---------------------------------------------------------------------------

/** 改変世界モードで書き換えられるマクロモデルの外生の入力。 */
export const MACRO_INPUT_KEYS = [
  "jp_policy_rate",
  "us_policy_rate",
  "usd_jpy",
  "oil_price",
] as const;
export const MacroInputKeySchema = z.enum(MACRO_INPUT_KEYS);
export type MacroInputKey = z.infer<typeof MacroInputKeySchema>;

export const MACRO_INPUT_LABELS_JA: Readonly<Record<MacroInputKey, string>> = {
  jp_policy_rate: "日本の政策金利（%）",
  us_policy_rate: "アメリカの政策金利（%）",
  usd_jpy: "円ドル相場（円/ドル）",
  oil_price: "原油価格（ドル/バレル）",
};

const YearRangeShape = { from: YearSchema, to: YearSchema };
const yearRangeOk = (change: { from: number; to: number }): boolean => change.from <= change.to;
const YEAR_RANGE_ERROR = { error: "from は to 以前の年にしてください" };

/** 入力を書き換える1つの変更。強さ（0〜1）は分岐点を選ぶときに掛ける。 */
export const InputEditSchema = z.discriminatedUnion("kind", [
  /** from〜to の年の値に value を足す */
  z
    .strictObject({
      kind: z.literal("add"),
      input: MacroInputKeySchema,
      ...YearRangeShape,
      value: z.number(),
    })
    .refine(yearRangeOk, YEAR_RANGE_ERROR),
  /** from〜to の年の値を value にする */
  z
    .strictObject({
      kind: z.literal("set_level"),
      input: MacroInputKeySchema,
      ...YearRangeShape,
      value: z.number(),
    })
    .refine(yearRangeOk, YEAR_RANGE_ERROR),
]);
export type InputEdit = z.infer<typeof InputEditSchema>;

export const BranchChangeSchema = z.discriminatedUnion("kind", [
  ...InputEditSchema.options,
  /**
   * from の年から to の年にかけての変化（急な値上がり・円高など）が起きなかったことにする。
   * from より後〜to の年は from の年の値のまま、to より後の年は実際の値 ×（from の値 ÷ to の値）。
   */
  z
    .strictObject({ kind: z.literal("remove_jump"), input: MacroInputKeySchema, ...YearRangeShape })
    .refine((change) => change.from < change.to, { error: "from は to より前の年にしてください" }),
  /** その出来事による一時的なずれ（packages/engine/src/macro/shocks.ts）を外す */
  z.strictObject({ kind: z.literal("remove_shocks"), eventCardIds: z.array(SlugSchema).min(1) }),
  /**
   * 過去の出来事と同じ大きさの一時的なずれが、year の年に中国・韓国・ドイツでもう一度起きることにする（P20）。
   * 大きさは packages/engine/src/macro/others-params.ts の値を使い、ここには書かない。
   */
  z.strictObject({
    kind: z.literal("repeat_shock"),
    eventCardId: SlugSchema,
    country: z.enum(["CN", "KR", "DE"]),
    target: z.enum(["demand", "price"]),
    year: YearSchema,
  }),
]);
export type BranchChange = z.infer<typeof BranchChangeSchema>;

/** 分岐点。出典つきの事実カード（eventCardId）の出来事を、起きなかった・違った形にする。 */
export const BranchPointSchema = z.strictObject({
  id: SlugSchema,
  eventCardId: SlugSchema,
  title: NonEmptyStringSchema,
  /** 何を変えるか（自分の言葉で） */
  summary: NonEmptyStringSchema,
  /** 分岐する年（最初に値が史実と変わる年） */
  year: YearSchema,
  kind: z.literal("counterfactual"),
  changes: z.array(BranchChangeSchema).min(1),
});
export type BranchPoint = z.infer<typeof BranchPointSchema>;

export const BranchPointListSchema = z.strictObject({
  kind: z.literal("counterfactual"),
  note: NonEmptyStringSchema,
  branchPoints: z.array(BranchPointSchema).min(1),
});
export type BranchPointList = z.infer<typeof BranchPointListSchema>;
