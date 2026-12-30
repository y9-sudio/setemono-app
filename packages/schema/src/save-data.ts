import { z } from "zod";
import { NonEmptyStringSchema, PlaceCodeSchema, SlugSchema, YearSchema } from "./common";
import { FutureScenarioSchema, InputEditSchema } from "./projection";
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
  /** 生年の範囲。P11 で1960〜2000年から、設計どおりの1920〜2030年に広げた */
  birthYearMin: 1920,
  birthYearMax: 2030,
  /** 史実再現テストの起点（ルール4）。1960年以後に生まれた主人公も、この年から計算する */
  startYear: 1960,
  /** 物価・賃金・家計の統計がそろい、お金を計算できる最初の年（P11） */
  moneyFromYear: 1947,
  /** 予測の上限（D4）。P10 で2060年から2100年に広げた */
  endYearMax: 2100,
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

// ---------------------------------------------------------------------------
// ズームイン（D7。P5：住宅購入と就職）
// ---------------------------------------------------------------------------

/** 建物の構造。建築単価の表（木造／木造以外）に対応する。 */
export const HOUSE_STRUCTURES = ["wood", "non_wood"] as const;
export const HouseStructureSchema = z.enum(HOUSE_STRUCTURES);
export type HouseStructure = z.infer<typeof HouseStructureSchema>;

export const HOUSE_STRUCTURE_LABELS_JA: Readonly<Record<HouseStructure, string>> = {
  wood: "木造",
  non_wood: "木造以外（鉄筋コンクリート造・鉄骨造など）",
};

/** 住宅ローン控除の住宅の種類（借入限度額・控除期間の区分）。入居年に区分がなければ一般の住宅として扱う。 */
export const HOUSE_TYPES = ["general", "certified", "zeh", "energy_efficient"] as const;
export const HouseTypeSchema = z.enum(HOUSE_TYPES);
export type HouseType = z.infer<typeof HouseTypeSchema>;

export const HOUSE_TYPE_LABELS_JA: Readonly<Record<HouseType, string>> = {
  general: "一般の住宅（省エネ基準を満たさない住宅を含む）",
  certified: "認定住宅（認定長期優良住宅・認定低炭素住宅）",
  zeh: "ZEH水準省エネ住宅",
  energy_efficient: "省エネ基準適合住宅",
};

/** 住宅ローンの商品。 */
export const LOAN_PRODUCTS = ["public_fixed", "private_variable"] as const;
export const LoanProductSchema = z.enum(LOAN_PRODUCTS);
export type LoanProduct = z.infer<typeof LoanProductSchema>;

export const LOAN_PRODUCT_LABELS_JA: Readonly<Record<LoanProduct, string>> = {
  public_fixed: "公的な固定金利（旧住宅金融公庫の基準金利）",
  private_variable: "民間の変動金利（短期プライムレート＋上乗せ）",
};

/** 住宅ローンの返済期間の上限（年）。 */
export const LOAN_YEARS_MAX = 35;

/** 住宅購入のズームインで決めたこと（新築の一戸建て・注文住宅を、土地と建物に分けて買う）。 */
export const HousePurchaseSchema = z.strictObject({
  /** 買う場所（市区町村の場所コード。例："JP-28214"） */
  place: PlaceCodeSchema.refine((place) => /^JP-\d{5}$/.test(place), {
    error: "place には市区町村の場所コード（例：JP-28214）を指定してください",
  }),
  /** 敷地の面積（m²） */
  landArea: z.int().min(30).max(2000),
  /** 建物の延べ床面積（m²） */
  floorArea: z.int().min(30).max(1000),
  structure: HouseStructureSchema,
  houseType: HouseTypeSchema,
  /** 頭金（円）。住宅資金から先に使い、足りない分を貯金から出す */
  downPayment: z.int().min(0),
  loanProduct: LoanProductSchema,
  /** 返済期間（年）。頭金だけで買うときも書く（借入が0なら使わない） */
  loanYears: z.int().min(1).max(LOAN_YEARS_MAX),
});
export type HousePurchase = z.infer<typeof HousePurchaseSchema>;

/** 企業規模（賃金構造基本統計調査の区分）。 */
export const FIRM_SIZES = ["large", "medium", "small"] as const;
export const FirmSizeSchema = z.enum(FIRM_SIZES);
export type FirmSize = z.infer<typeof FirmSizeSchema>;

export const FIRM_SIZE_LABELS_JA: Readonly<Record<FirmSize, string>> = {
  large: "大企業（1,000人以上）",
  medium: "中企業（100〜999人）",
  small: "小企業（10〜99人）",
};

/** 雇用形態（賃金構造基本統計調査の区分）。 */
export const EMPLOYMENT_TYPES = ["regular", "non_regular"] as const;
export const EmploymentTypeSchema = z.enum(EMPLOYMENT_TYPES);
export type EmploymentType = z.infer<typeof EmploymentTypeSchema>;

export const EMPLOYMENT_TYPE_LABELS_JA: Readonly<Record<EmploymentType, string>> = {
  regular: "正社員・正職員",
  non_regular: "正社員・正職員以外",
};

/** 業種（P21）。輸出の増減が届く強さと、年収が違う。 */
export const JOB_INDUSTRIES = ["manufacturing", "other"] as const;
export const JobIndustrySchema = z.enum(JOB_INDUSTRIES);
export type JobIndustry = z.infer<typeof JobIndustrySchema>;
export const JOB_INDUSTRY_LABELS_JA: Readonly<Record<JobIndustry, string>> = {
  manufacturing: "製造業",
  other: "製造業以外",
};

/** 就職のズームインで応募する仕事（働き始める年、失業中、転職したい年に選べる）。 */
export const JobApplicationSchema = z.strictObject({
  firmSize: FirmSizeSchema,
  employment: EmploymentTypeSchema,
  /** 省略すると、業種を決めない（住む街の産業の平均として計算する） */
  industry: JobIndustrySchema.optional(),
});
export type JobApplication = z.infer<typeof JobApplicationSchema>;

// ---------------------------------------------------------------------------
// 街への働きかけと商売（D8）
// ---------------------------------------------------------------------------

/** 街への働きかけ。選んだ年から、変えるかやめる（none）まで毎年続く。 */
export const TOWN_ACTIONS = [
  "none",
  "children",
  "commerce",
  "housing",
  "greenery",
  "elderly",
] as const;
export const TownActionSchema = z.enum(TOWN_ACTIONS);
export type TownAction = z.infer<typeof TownActionSchema>;

/** 商売の動き（商店主 → 経営者 → 開発業者と進むか、やめる）。 */
export const BUSINESS_MOVES = ["open_shop", "expand", "develop", "close"] as const;
export const BusinessMoveSchema = z.enum(BUSINESS_MOVES);
export type BusinessMove = z.infer<typeof BusinessMoveSchema>;

/** ある年に主人公が行った選択。何も記録がない年は「何もしない（既定の行動）」。 */
export const TurnChoiceSchema = z
  .strictObject({
    year: YearSchema,
    allocation: AllocationSchema.optional(),
    eventResponses: z.array(EventResponseSchema).optional(),
    /** 住宅購入のズームイン（P5） */
    housePurchase: HousePurchaseSchema.optional(),
    /** 就職のズームイン（P5） */
    jobApplication: JobApplicationSchema.optional(),
    /** 街への働きかけ（D8）。変えた年だけ記録する */
    townAction: TownActionSchema.optional(),
    /** 商売の動き（D8） */
    businessMove: BusinessMoveSchema.optional(),
  })
  .superRefine((choice, ctx) => {
    if (
      choice.allocation === undefined &&
      (choice.eventResponses ?? []).length === 0 &&
      choice.housePurchase === undefined &&
      choice.jobApplication === undefined &&
      choice.townAction === undefined &&
      choice.businessMove === undefined
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "allocation・eventResponses・housePurchase・jobApplication・townAction・businessMove のどれかが必要です（何もしない年は記録しない）",
      });
    }
    if (
      choice.businessMove !== undefined &&
      (choice.housePurchase !== undefined || choice.jobApplication !== undefined)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["businessMove"],
        message: "商売の動きは、住宅購入や就職の応募と同じ年には選べません",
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

/**
 * 改変世界と架空波及の設定（P7。D12）。初期条件の一部としてセーブデータに入る。
 * - branchPoints・inputEdits：改変世界モード（mode = "counterfactual"）のときだけ書ける
 * - spillover：波及ルールの遅れと強さを自分で決める（架空波及シミュレーション。未来の年だけに効く）
 * - overseasStrength：海外の景気が日本に届く強さ（架空波及シミュレーション。未来の年と、改変世界で分岐した年から先に効く）
 */
export const SpilloverSettingSchema = z.strictObject({
  /** 波及ルールの ID（data/spillover/） */
  id: z.string().regex(/^[a-z]{2}-[a-z]{2}\.[a-z0-9_]+$/),
  enabled: z.boolean(),
  /** 遅れ（年）。負の値は日本が先行（アメリカから日本へは届かない） */
  lagYears: z.int().min(-50).max(50),
  strength: z.number().min(0).max(1),
});
export type SpilloverSetting = z.infer<typeof SpilloverSettingSchema>;

/** 中国・韓国・ドイツの景気が日本に届く強さの上限（倍）。1 が輸出の割合どおり */
export const OVERSEAS_STRENGTH_MAX = 3;
const OverseasStrengthSchema = z.number().min(0).max(OVERSEAS_STRENGTH_MAX).optional();

export const WorldSettingsSchema = z
  .strictObject({
    branchPoints: z
      .array(z.strictObject({ id: SlugSchema, strength: z.number().min(0).max(1) }))
      .optional(),
    inputEdits: z.array(InputEditSchema).optional(),
    /** 省略時は検証済みの波及ルールを、データの遅れと強さのまま使う */
    spillover: z.array(SpilloverSettingSchema).optional(),
    /** 中国・韓国・ドイツの景気が日本に届く強さの倍率（P20）。省略した国は 1（輸出の割合どおり） */
    overseasStrength: z
      .strictObject({
        CN: OverseasStrengthSchema,
        KR: OverseasStrengthSchema,
        DE: OverseasStrengthSchema,
      })
      .optional(),
  })
  .superRefine((world, ctx) => {
    addDuplicateIssues(
      (world.branchPoints ?? []).map((point) => point.id),
      ["branchPoints"],
      "同じ分岐点が重複しています",
      ctx,
    );
    addDuplicateIssues(
      (world.spillover ?? []).map((rule) => rule.id),
      ["spillover"],
      "同じ波及ルールの設定が重複しています",
      ctx,
    );
  });
export type WorldSettings = z.infer<typeof WorldSettingsSchema>;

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
    /**
     * プレイヤーが選び始める年（P11。2026-12-27 承認）。省略時は startYear から。
     * これより前の年も計算するが、進路はその時代の統計を確率にした乱数で、ほかは既定の選び方で決まり、選択は書けない。
     */
    playFromYear: YearSchema.optional(),
    /** シミュレーションを終える年（この年の年ターンまで処理する） */
    endYear: YearSchema.max(DESIGN_LIMITS.simulationYearMax),
    /** 改変世界・架空波及の設定（P7）。省略時は史実どおり・検証済みの波及ルール */
    world: WorldSettingsSchema.optional(),
  })
  .refine((initial) => initial.startYear <= initial.endYear, {
    error: "startYear は endYear 以前にしてください",
    path: ["startYear"],
  })
  .refine(
    ({ playFromYear, startYear, endYear }) =>
      playFromYear === undefined || (playFromYear >= startYear && playFromYear <= endYear),
    {
      error: "playFromYear は startYear から endYear までの年にしてください",
      path: ["playFromYear"],
    },
  )
  .superRefine((initial, ctx) => {
    const changes =
      (initial.world?.branchPoints ?? []).length + (initial.world?.inputEdits ?? []).length;
    if (initial.mode === "historical" && changes > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["world"],
        message: "分岐点・入力の書き換えは改変世界モード（counterfactual）のときだけ使えます",
      });
    }
    if (initial.mode === "counterfactual" && changes === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["world"],
        message: "改変世界モードでは分岐点か入力の書き換えを1つ以上選んでください",
      });
    }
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
      const firstYear = save.initial.playFromYear ?? save.initial.startYear;
      if (choice.year < firstYear || choice.year > save.initial.endYear) {
        ctx.addIssue({
          code: "custom",
          path: ["choices", index, "year"],
          message: "選択の年が、選べる期間（始まりの年から終わりの年まで）の外です",
        });
      }
    });
  });
export type SaveData = z.infer<typeof SaveDataSchema>;

/**
 * セーブの枠（P7）。画面（IndexedDB）に保存する1件。中身はセーブデータ（初期条件＋シード＋選択の履歴）で、
 * 「ここで分岐」で作った分岐は、もとのセーブ（parentId）と分かれた年（branchYear）を持つ。
 */
export const SaveSlotSchema = z
  .strictObject({
    id: z.string().regex(/^[A-Za-z0-9-]{1,64}$/),
    name: NonEmptyStringSchema.max(80),
    /** 保存した日時（ISO 8601） */
    savedAt: z.iso.datetime(),
    parentId: z
      .string()
      .regex(/^[A-Za-z0-9-]{1,64}$/)
      .optional(),
    branchYear: YearSchema.optional(),
    save: SaveDataSchema,
  })
  .refine((slot) => (slot.parentId === undefined) === (slot.branchYear === undefined), {
    error: "parentId と branchYear は両方書くか、両方省略してください",
  });
export type SaveSlot = z.infer<typeof SaveSlotSchema>;
