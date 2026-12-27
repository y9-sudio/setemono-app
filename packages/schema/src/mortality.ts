import { z } from "zod";
import { NonEmptyStringSchema, PlaceCodeSchema, YearSchema } from "./common";
import { SourceRefSchema } from "./source";

/**
 * 年齢別の死亡率（主人公の寿命の判定に使う）。scripts/build_mortality.py が作る。
 * rates[i] は、(ageFrom + i) 歳の人が1年のうちに亡くなる割合（男女計）。
 */
export const MortalityTableSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z]{2}\.mortality$/),
    place: PlaceCodeSchema,
    title: NonEmptyStringSchema,
    unit: NonEmptyStringSchema,
    ageFrom: z.int().min(0),
    ageTo: z.int().max(120),
    years: z
      .array(
        z.strictObject({
          year: YearSchema,
          kind: z.enum(["fact", "projection", "extrapolation"]),
          rates: z.array(z.number().gt(0).lt(1)),
        }),
      )
      .min(1),
    sources: z.array(SourceRefSchema).min(1),
    note: NonEmptyStringSchema,
  })
  .superRefine((table, ctx) => {
    table.years.forEach((row, index) => {
      if (row.rates.length !== table.ageTo - table.ageFrom + 1) {
        ctx.addIssue({
          code: "custom",
          path: ["years", index, "rates"],
          message: "死亡率の数が年齢の範囲と合いません",
        });
      }
      const previous = table.years[index - 1];
      if (previous !== undefined && row.year !== previous.year + 1) {
        ctx.addIssue({
          code: "custom",
          path: ["years", index, "year"],
          message: "年は1年ずつ続けてください",
        });
      }
    });
  });
export type MortalityTable = z.infer<typeof MortalityTableSchema>;
