import { z } from "zod";
import { IsoDateSchema, NonEmptyStringSchema, SlugSchema } from "./common";
import { addDuplicateIssues } from "./refinements";

// ---------------------------------------------------------------------------
// 出典台帳（data/sources.json）
//
// 出典の中身（機関名・資料名・URL・ライセンス）は台帳に1回だけ書き、
// 各データは台帳の ID と取得日で出典を指す（P1 で承認された決定2）。
// data/SOURCES.md は台帳から自動生成する。
// ---------------------------------------------------------------------------

const HttpUrlSchema = z.url({ protocol: /^https?$/ });

/** 出典ID（例："jp-mic-labour-force-survey"）。 */
export const SourceIdSchema = SlugSchema;

/** 再配布（生データをリポジトリに置くこと）の可否。unknown のものは置かない。 */
export const RedistributionSchema = z.enum(["allowed", "not_allowed", "unknown"]);
export type Redistribution = z.infer<typeof RedistributionSchema>;

/** 利用条件の確認状況。needs_review は規約本文を読めていないもの（報告して確認を待つ）。 */
export const TermsStatusSchema = z.enum(["confirmed", "needs_review"]);
export type TermsStatus = z.infer<typeof TermsStatusSchema>;

/** 取得方法（ルール7：規約で禁止されたスクレイピングはしない）。 */
export const RetrievalMethodSchema = z.enum(["api", "file_download"]);
export type RetrievalMethod = z.infer<typeof RetrievalMethodSchema>;

export const LicenseSchema = z.strictObject({
  /** 正式名と版（例："公共データ利用規約（第1.0版）"、"CC BY 4.0"） */
  name: NonEmptyStringSchema,
  /** 規約本文の URL */
  url: HttpUrlSchema,
  /** 規約を確認した日 */
  checkedOn: IsoDateSchema,
  status: TermsStatusSchema,
  /** 表示義務の有無。true ならゲーム内のクレジットに出す */
  attributionRequired: z.boolean(),
  /** クレジットに出す文面（attributionRequired のとき必須） */
  attribution: NonEmptyStringSchema.optional(),
  /** 加工したことを示す文面の例（規約が求める場合） */
  modificationNotice: NonEmptyStringSchema.optional(),
  redistribution: RedistributionSchema,
  /** 規約の要点（再配布・加工・商用利用・禁止事項など）と、確認できなかった点 */
  note: NonEmptyStringSchema.optional(),
});
export type License = z.infer<typeof LicenseSchema>;

/** 台帳の1件。1つの資料（統計表・データセット・API）につき1件。 */
export const SourceRecordSchema = z
  .strictObject({
    id: SourceIdSchema,
    /** 機関名（例：総務省統計局） */
    publisher: NonEmptyStringSchema,
    /** 資料名（例：労働力調査 長期時系列データ） */
    title: NonEmptyStringSchema,
    /** 資料のページの URL */
    url: HttpUrlSchema,
    license: LicenseSchema,
    retrieval: z.strictObject({
      method: RetrievalMethodSchema,
      /** 取得・整形スクリプト（リポジトリのルートからの相対パス。例："scripts/fetch/jp_estat.py"） */
      script: z.string().regex(/^scripts\/[\w./-]+$/, "scripts/ 以下のパスを書いてください"),
      /** API キーが必要か。キーはリポジトリに置かない（P1 で承認された決定5） */
      keyRequired: z.boolean(),
    }),
    note: NonEmptyStringSchema.optional(),
  })
  .superRefine((record, ctx) => {
    if (record.license.attributionRequired && record.license.attribution === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["license", "attribution"],
        message: "表示義務のある出典には、クレジットに出す文面（attribution）が必要です（ルール7）",
      });
    }
  });
export type SourceRecord = z.infer<typeof SourceRecordSchema>;

/** 出典台帳（data/sources.json）。 */
export const SourceRegistrySchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    sources: z.array(SourceRecordSchema),
  })
  .superRefine((registry, ctx) => {
    addDuplicateIssues(
      registry.sources.map((record) => record.id),
      ["sources"],
      "出典IDが重複しています",
      ctx,
    );
  });
export type SourceRegistry = z.infer<typeof SourceRegistrySchema>;

// ---------------------------------------------------------------------------
// データの側から出典を指すもの
// ---------------------------------------------------------------------------

/**
 * 出典への参照（ルール1）。台帳の ID・取得日・資料の中の場所を持つ。
 * ID が台帳にあるかどうかは、データ検証テスト（tests/data）で確かめる。
 */
export const SourceRefSchema = z.strictObject({
  sourceId: SourceIdSchema,
  /** 取得日（YYYY-MM-DD） */
  accessedOn: IsoDateSchema,
  /** 資料の中の場所（表番号・シート名・系列コードなど） */
  locator: NonEmptyStringSchema.optional(),
});
export type SourceRef = z.infer<typeof SourceRefSchema>;

/** 出典が必須の種類（P1 で承認された決定1：fact に加えて projection も必須）。 */
export const KINDS_REQUIRING_SOURCES = ["fact", "projection"] as const;

export function requiresSources(kind: string): boolean {
  return (KINDS_REQUIRING_SOURCES as readonly string[]).includes(kind);
}

/** 台帳にない出典IDを探す（データ検証用）。 */
export function findUnknownSourceIds(
  registry: SourceRegistry,
  refs: readonly SourceRef[],
): string[] {
  const known = new Set(registry.sources.map((record) => record.id));
  return [...new Set(refs.map((ref) => ref.sourceId))].filter((id) => !known.has(id)).sort();
}
