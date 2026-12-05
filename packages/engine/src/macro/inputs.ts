import type { IndicatorSeries } from "@toki/schema";
import { SimulationInputError } from "../core/context";

/**
 * マクロモデルの外生の入力（DESIGN.md「承認済みの決定」：外生＋計算の分離）。
 * 史実モードではデータの値を使い、改変世界モードではここを書き換えて計算する（P7）。
 */
export interface CountryInputs {
  /** 生産年齢人口（15〜64歳、人）。総人口 × 生産年齢人口の割合 */
  readonly workingAgePopulation: number;
  /** 政策金利（%、年率）。日本は旧・公定歩合（期末）、アメリカは FF 金利（年平均） */
  readonly policyRate: number;
}

export interface MacroYearInputs {
  readonly year: number;
  /** 原油価格（ドル/バレル、名目、年平均） */
  readonly oilPriceUsd: number;
  /** 円ドル相場（円/ドル、年平均） */
  readonly usdJpy: number;
  readonly JP: CountryInputs;
  readonly US: CountryInputs;
}

/** 入力に使う指標の ID。 */
export const MACRO_INPUT_INDICATORS = {
  oilPrice: "world.crude_oil_price",
  usdJpy: "jp.usd_jpy",
  jpPolicyRate: "jp.basic_discount_rate",
  usPolicyRate: "us.federal_funds_rate",
  jpPopulation: "jp.population",
  usPopulation: "us.population",
  jpWorkingAgeShare: "jp.working_age_share",
  usWorkingAgeShare: "us.working_age_share",
} as const;

/** 指標 ID → 年 → 値 の表。 */
export type IndicatorTable = ReadonlyMap<string, ReadonlyMap<number, number>>;

export function indexIndicators(indicators: readonly IndicatorSeries[]): IndicatorTable {
  const table = new Map<string, ReadonlyMap<number, number>>();
  for (const series of indicators) {
    table.set(series.id, new Map(series.points.map((point) => [point.year, point.value])));
  }
  return table;
}

/** その年の値。ない年は例外にする（推測で埋めない。ルール1）。 */
export function requireValue(table: IndicatorTable, id: string, year: number): number {
  const value = table.get(id)?.get(year);
  if (value === undefined) {
    throw new SimulationInputError(`マクロモデルの入力 ${id} に ${year} 年の値がありません`);
  }
  return value;
}

/** その年の値。ない年は undefined。 */
export function optionalValue(table: IndicatorTable, id: string, year: number): number | undefined {
  return table.get(id)?.get(year);
}

/** データから1年分の外生の入力を作る。 */
export function macroInputsFromData(table: IndicatorTable, year: number): MacroYearInputs {
  const ids = MACRO_INPUT_INDICATORS;
  const wap = (population: string, share: string): number =>
    (requireValue(table, population, year) * requireValue(table, share, year)) / 100;
  return {
    year,
    oilPriceUsd: requireValue(table, ids.oilPrice, year),
    usdJpy: requireValue(table, ids.usdJpy, year),
    JP: {
      workingAgePopulation: wap(ids.jpPopulation, ids.jpWorkingAgeShare),
      policyRate: requireValue(table, ids.jpPolicyRate, year),
    },
    US: {
      workingAgePopulation: wap(ids.usPopulation, ids.usWorkingAgeShare),
      policyRate: requireValue(table, ids.usPolicyRate, year),
    },
  };
}
