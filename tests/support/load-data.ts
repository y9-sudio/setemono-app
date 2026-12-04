/** テスト用：data/ の実データ（指標の時系列）を読み込む。 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { IndicatorSeriesSchema, type IndicatorSeries } from "@toki/schema";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const DATA = path.join(ROOT, "data");

/** data/countries/<国>/indicators/*.json のパスを、決まった順で返す。 */
export function indicatorFiles(): string[] {
  const countriesDir = path.join(DATA, "countries");
  return readdirSync(countriesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((country) => {
      const dir = path.join(countriesDir, country.name, "indicators");
      return readdirSync(dir)
        .filter((name) => name.endsWith(".json"))
        .map((name) => path.join(dir, name));
    })
    .sort();
}

/** 国レベルの指標をすべて読み、スキーマで検証して返す。 */
export function loadCountryIndicators(): IndicatorSeries[] {
  return indicatorFiles().map((file) =>
    IndicatorSeriesSchema.parse(JSON.parse(readFileSync(file, "utf-8")) as unknown),
  );
}

/** data/spillover/*.json（波及ルール）のパスを、決まった順で返す。 */
export function spilloverFiles(): string[] {
  const dir = path.join(DATA, "spillover");
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => path.join(dir, name))
    .sort();
}
