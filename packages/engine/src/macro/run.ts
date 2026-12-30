import { SimulationInputError } from "../core/context";
import {
  macroInputsFromData,
  optionalValue,
  requireValue,
  type IndicatorTable,
  type MacroYearInputs,
} from "./inputs";
import { RATE_LIMITS, type RateLimits } from "./limits";
import {
  stepMacro,
  type Country,
  type CountryOutputs,
  type CountryState,
  type MacroShock,
  type MacroState,
} from "./model";
import type { MacroParams } from "./params";

/** 初期状態に使う指標の ID。 */
export const MACRO_STATE_INDICATORS = {
  JP: {
    productivity: "jp.real_gdp_ppp",
    cpi: "jp.cpi",
    unemployment: "jp.unemployment_rate",
  },
  US: {
    productivity: "us.real_gdp_ppp",
    cpi: "us.cpi",
    unemployment: "us.unemployment_rate",
  },
} as const;

/**
 * 初期状態をデータから作るときの補い。
 * データの最初の年（1960年）は前の年の物価がないので、その年の物価上昇率をここで与える。
 */
export interface InitialAssumptions {
  /** 前年の物価がないときに使う、開始年の物価上昇率（%）。モデルの設定値 */
  readonly inflationWhenUnknown: Readonly<Record<Country, number>>;
}

/**
 * 1960年から計算するときの開始年の物価上昇率（DEFAULT_MACRO_PARAMS といっしょに当てはめた値）。
 * 1960年の実績の物価上昇率ではなく、翌年の期待物価上昇率のもとになる「開始時点の物価の勢い」を表す
 * モデルの設定値（ルール2）。1961年以降から始めるときは使わない（前年の CPI から計算する）。
 */
export const DEFAULT_INITIAL_ASSUMPTIONS: InitialAssumptions = {
  inflationWhenUnknown: { JP: 6.4774, US: 2.331 },
};

/**
 * startYear の終わりの状態をデータから作る。
 * - 生産性：購買力平価の実質GDP ÷ 生産年齢人口（Penn World Table）
 * - 物価上昇率：前の年の CPI があればそこから計算し、なければ assumptions の値
 * - 失業率：その年の値。構造的な失業率も同じ値から始める
 * - 需給のずれ・実質金利と中立の金利の差：0 から始める（モデルの仮定）
 */
export function macroStateFromData(
  table: IndicatorTable,
  startYear: number,
  assumptions: InitialAssumptions,
): MacroState {
  const inputs = macroInputsFromData(table, startYear);
  const countryState = (country: Country): CountryState => {
    const ids = MACRO_STATE_INDICATORS[country];
    const gdp = requireValue(table, ids.productivity, startYear);
    const cpi = requireValue(table, ids.cpi, startYear);
    const previousCpi = optionalValue(table, ids.cpi, startYear - 1);
    const unemployment = requireValue(table, ids.unemployment, startYear);
    return {
      // real_gdp_ppp は百万ドル、生産年齢人口は人
      productivityLog: Math.log((gdp * 1e6) / inputs[country].workingAgePopulation),
      outputGap: 0,
      inflation:
        previousCpi === undefined
          ? assumptions.inflationWhenUnknown[country]
          : 100 * Math.log(cpi / previousCpi),
      unemployment,
      structuralUnemployment: unemployment,
      realRateGap: 0,
    };
  };
  return { year: startYear, inputs, JP: countryState("JP"), US: countryState("US") };
}

export interface MacroRunYear {
  readonly year: number;
  readonly outputs: Readonly<Record<Country, CountryOutputs>>;
}

export interface MacroRunOptions {
  readonly shocks?: readonly MacroShock[];
  readonly limits?: RateLimits;
  /** 年ごとの外生の入力を差し替える（改変世界モード。既定はデータの値） */
  readonly inputsForYear?: (year: number) => MacroYearInputs;
  /** 海外の景気が日本の需給のずれに足す幅（%。P20）。省略時は 0 */
  readonly overseasDemand?: (year: number) => number;
}

/** 初期状態から endYear まで、1年ずつ通しで計算する。 */
export function runMacro(
  initial: MacroState,
  endYear: number,
  params: MacroParams,
  table: IndicatorTable,
  options: MacroRunOptions = {},
): MacroRunYear[] {
  if (endYear <= initial.year) {
    throw new SimulationInputError(
      `終わりの年（${endYear}）は始まりの年（${initial.year}）より後にする`,
    );
  }
  const inputsForYear = options.inputsForYear ?? ((year) => macroInputsFromData(table, year));
  const results: MacroRunYear[] = [];
  let state = initial;
  for (let year = initial.year + 1; year <= endYear; year += 1) {
    const step = stepMacro(
      state,
      inputsForYear(year),
      params,
      options.shocks ?? [],
      options.limits ?? RATE_LIMITS,
      options.overseasDemand?.(year) ?? 0,
    );
    results.push({ year, outputs: step.outputs });
    state = step.state;
  }
  return results;
}
