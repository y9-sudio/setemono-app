import { z } from "zod";
import { IsoDateSchema, NonEmptyStringSchema } from "./common";

/**
 * 出典（ルール1）。機関名・資料名・URL・取得日の4つは必須。
 * ライセンスと利用条件は data/SOURCES.md にも記録する（ルール7）。
 */
export const SourceSchema = z.strictObject({
  /** 機関名（例：総務省統計局） */
  publisher: NonEmptyStringSchema,
  /** 資料名（例：消費者物価指数 2020年基準） */
  title: NonEmptyStringSchema,
  /** 資料の URL（http / https） */
  url: z.url({ protocol: /^https?$/ }),
  /** 取得日（YYYY-MM-DD） */
  accessedOn: IsoDateSchema,
  /** ライセンス（例：CC BY 4.0、政府標準利用規約 第2.0版） */
  license: NonEmptyStringSchema.optional(),
  /** 補足（表番号、該当ページなど） */
  note: NonEmptyStringSchema.optional(),
});
export type Source = z.infer<typeof SourceSchema>;
