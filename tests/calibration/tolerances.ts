/** tests/calibration/tolerances.json（指標ごとの許容誤差と根拠）の形と読み込み。 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const NonEmpty = z.string().min(1);

export const ToleranceSchema = z.strictObject({
  /** 何の値か（例："実質成長率（%、前年からの対数の変化率×100）"） */
  label: NonEmpty,
  /** 1段目：毎年の誤差（モデル − 実績）の大きさの上限（大きく外れる年がないこと） */
  maxAbsError: z.number().positive(),
  /** 2段目：比べた年すべての誤差の RMSE（二乗平均の平方根）の上限（全体の当てはまり） */
  maxRmse: z.number().positive(),
  /** 許容誤差の根拠 */
  rationale: NonEmpty,
  /** 比べない年と理由（データの問題など。モデルの都合では除かない） */
  excludedYears: z.array(z.strictObject({ year: z.int(), reason: NonEmpty })),
});
export type Tolerance = z.infer<typeof ToleranceSchema>;

export const TolerancesFileSchema = z.strictObject({
  description: NonEmpty,
  period: z.strictObject({ from: z.int(), to: z.int(), note: NonEmpty }),
  indicators: z.record(z.string(), ToleranceSchema),
  /** 中国・韓国・ドイツ（P19。others.test.ts） */
  otherCountries: z.strictObject({
    description: NonEmpty,
    indicators: z.record(z.string(), ToleranceSchema),
  }),
});
export type TolerancesFile = z.infer<typeof TolerancesFileSchema>;

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "tolerances.json");

export function loadTolerances(): TolerancesFile {
  return TolerancesFileSchema.parse(JSON.parse(readFileSync(FILE, "utf-8")) as unknown);
}
