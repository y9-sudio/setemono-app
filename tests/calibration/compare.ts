/**
 * 史実再現テストの比較の部品：実績の値（データから計算）とモデルの値を、指標ごと・年ごとに並べる。
 */
import type { CountryOutputs, MacroRunYear } from "@toki/engine";
import type { IndicatorTable } from "@toki/engine";
import type { Tolerance } from "./tolerances";

/** 比べる指標と、実績の作り方。 */
export const COMPARED = {
  "jp.real_growth": {
    country: "JP",
    output: "realGrowth",
    series: "jp.real_gdp",
    transform: "log_change",
  },
  "us.real_growth": {
    country: "US",
    output: "realGrowth",
    series: "us.real_gdp",
    transform: "log_change",
  },
  "jp.inflation": { country: "JP", output: "inflation", series: "jp.cpi", transform: "log_change" },
  "us.inflation": { country: "US", output: "inflation", series: "us.cpi", transform: "log_change" },
  "jp.unemployment": {
    country: "JP",
    output: "unemployment",
    series: "jp.unemployment_rate",
    transform: "level",
  },
  "us.unemployment": {
    country: "US",
    output: "unemployment",
    series: "us.unemployment_rate",
    transform: "level",
  },
  "jp.long_rate": {
    country: "JP",
    output: "longRate",
    series: "jp.jgb_10y_yield",
    transform: "level",
  },
  "us.long_rate": {
    country: "US",
    output: "longRate",
    series: "us.treasury_10y_yield",
    transform: "level",
  },
} as const satisfies Record<
  string,
  {
    country: "JP" | "US";
    output: keyof CountryOutputs;
    series: string;
    transform: "log_change" | "level";
  }
>;

export type ComparedId = keyof typeof COMPARED;

/** 実績の値。データのない年は undefined（比べない）。 */
export function actualValue(
  table: IndicatorTable,
  id: ComparedId,
  year: number,
): number | undefined {
  const spec = COMPARED[id];
  const values = table.get(spec.series);
  const current = values?.get(year);
  if (current === undefined) return undefined;
  if (spec.transform === "level") return current;
  const previous = values?.get(year - 1);
  return previous === undefined ? undefined : 100 * Math.log(current / previous);
}

export interface YearComparison {
  readonly year: number;
  readonly actual: number;
  readonly model: number;
  readonly error: number;
  readonly withinTolerance: boolean;
}

export interface IndicatorComparison {
  readonly id: ComparedId;
  readonly years: readonly YearComparison[];
  /** 比べなかった年（データがない年と、tolerances.json で除いた年） */
  readonly skipped: readonly number[];
  readonly rmse: number;
  readonly maxAbsError: number;
}

export function compareIndicator(
  table: IndicatorTable,
  run: readonly MacroRunYear[],
  id: ComparedId,
  tolerance: Tolerance,
): IndicatorComparison {
  const spec = COMPARED[id];
  const excluded = new Set(tolerance.excludedYears.map((entry) => entry.year));
  const years: YearComparison[] = [];
  const skipped: number[] = [];
  for (const { year, outputs } of run) {
    const actual = actualValue(table, id, year);
    if (actual === undefined || excluded.has(year)) {
      skipped.push(year);
      continue;
    }
    const model = outputs[spec.country][spec.output];
    if (typeof model !== "number") throw new TypeError(`${id}: モデルの値が数値ではありません`);
    const error = model - actual;
    years.push({
      year,
      actual,
      model,
      error,
      withinTolerance: Math.abs(error) <= tolerance.maxAbsError,
    });
  }
  const squares = years.reduce((sum, entry) => sum + entry.error ** 2, 0);
  return {
    id,
    years,
    skipped,
    rmse: years.length === 0 ? 0 : Math.sqrt(squares / years.length),
    maxAbsError: years.reduce((max, entry) => Math.max(max, Math.abs(entry.error)), 0),
  };
}

/** 失敗したときに読みやすい一覧（許容誤差を超えた年）。 */
export function describeFailures(comparison: IndicatorComparison, tolerance: Tolerance): string {
  const failures = comparison.years.filter((entry) => !entry.withinTolerance);
  const lines = failures.map(
    (entry) =>
      `  ${entry.year}年：実績 ${entry.actual.toFixed(2)}、モデル ${entry.model.toFixed(2)}、` +
      `誤差 ${entry.error.toFixed(2)}（許容 ±${tolerance.maxAbsError.toFixed(2)}）`,
  );
  return [`${comparison.id}：許容誤差を超えた年が ${failures.length} 件`, ...lines].join("\n");
}
