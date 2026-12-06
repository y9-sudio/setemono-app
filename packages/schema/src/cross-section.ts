import { z } from "zod";
import {
  IndicatorIdSchema,
  NonEmptyStringSchema,
  PlaceCodeSchema,
  SlugSchema,
  YearSchema,
} from "./common";
import { addDuplicateIssues } from "./refinements";
import { SourceRefSchema } from "./source";

/** 断面の表の1つの軸（例：学歴）。値のコード → 画面に出す名前。 */
export const CrossSectionDimensionSchema = z.strictObject({
  title: NonEmptyStringSchema,
  values: z.record(SlugSchema, NonEmptyStringSchema),
});
export type CrossSectionDimension = z.infer<typeof CrossSectionDimensionSchema>;

export const CrossSectionRowSchema = z.strictObject({
  /** 軸の名前 → 値のコード（例：{ education: "university", age: "30_34" }） */
  dims: z.record(SlugSchema, SlugSchema),
  value: z.number(),
});
export type CrossSectionRow = z.infer<typeof CrossSectionRowSchema>;

/**
 * ある1年の断面の表（例：2025年の年齢・学歴別の年収）。時系列ではなく、1つの調査年の分け方ごとの値。
 * 事実データなので出典が必須（ルール1）。種類は fact だけ（断面を別の年に使うのは計算の仮定で、エンジンの側で示す）。
 */
export const CrossSectionTableSchema = z
  .strictObject({
    id: IndicatorIdSchema,
    place: PlaceCodeSchema,
    title: NonEmptyStringSchema,
    unit: NonEmptyStringSchema,
    /** 調査の年 */
    year: YearSchema,
    kind: z.literal("fact"),
    dimensions: z.record(SlugSchema, CrossSectionDimensionSchema),
    rows: z.array(CrossSectionRowSchema).min(1),
    sources: z.array(SourceRefSchema).min(1, "断面の表には出典が1件以上必要です（ルール1）"),
    note: NonEmptyStringSchema.optional(),
  })
  .superRefine((table, ctx) => {
    if (!table.id.startsWith(`${table.place.toLowerCase()}.`)) {
      ctx.addIssue({
        code: "custom",
        path: ["id"],
        message: `表のID ${table.id} は場所 ${table.place} の小文字で始めてください`,
      });
    }
    const dimensionNames = Object.keys(table.dimensions).sort();
    table.rows.forEach((row, index) => {
      const names = Object.keys(row.dims).sort();
      if (names.join(",") !== dimensionNames.join(",")) {
        ctx.addIssue({
          code: "custom",
          path: ["rows", index, "dims"],
          message: `行の軸（${names.join(",")}）が表の軸（${dimensionNames.join(",")}）と合っていません`,
        });
        return;
      }
      for (const [name, code] of Object.entries(row.dims)) {
        if (!(code in (table.dimensions[name]?.values ?? {}))) {
          ctx.addIssue({
            code: "custom",
            path: ["rows", index, "dims", name],
            message: `軸 ${name} に値 ${code} の定義がありません`,
          });
        }
      }
    });
    addDuplicateIssues(
      table.rows.map((row) =>
        dimensionNames.map((name) => `${name}=${row.dims[name] ?? ""}`).join("&"),
      ),
      ["rows"],
      "同じ軸の組み合わせの行が重複しています",
      ctx,
    );
  });
export type CrossSectionTable = z.infer<typeof CrossSectionTableSchema>;
