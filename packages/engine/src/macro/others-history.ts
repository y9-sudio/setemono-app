import { requireValue, MACRO_INPUT_INDICATORS, optionalValue, type IndicatorTable } from "./inputs";
import type { MacroState } from "./model";
import {
  otherCountryIds,
  otherStateAt,
  otherWorkingAge,
  runOtherCountry,
  type OtherCountry,
  type OtherCountryInputs,
  type OtherCountryRunYear,
} from "./others";
import { OTHER_COUNTRY_SETTINGS, OTHER_HISTORICAL_SHOCKS } from "./others-params";
import type { MacroRunYear } from "./run";

/** 日本・アメリカの通しの計算（run.ts）から、3か国が受け取るアメリカの値を作る。 */
export function leaderFromRun(
  start: MacroState,
  run: readonly MacroRunYear[],
): ReadonlyMap<number, OtherCountryInputs["leader"]> {
  const out = new Map<number, OtherCountryInputs["leader"]>();
  let previousProductivityLog = start.US.productivityLog;
  for (const { year, outputs } of run) {
    const { productivityGrowth, outputGap } = outputs.US;
    out.set(year, { previousProductivityLog, productivityGrowth, outputGap });
    previousProductivityLog += productivityGrowth / 100;
  }
  return out;
}

/** 史実の期間を、始まりの年のデータから endYear まで通しで計算する（史実再現テスト。P19）。 */
export function runOtherCountryHistory(
  table: IndicatorTable,
  country: OtherCountry,
  leaders: ReadonlyMap<number, OtherCountryInputs["leader"]>,
  endYear: number,
): OtherCountryRunYear[] {
  const { params, startYear, initialInflation } = OTHER_COUNTRY_SETTINGS[country];
  return runOtherCountry({
    country,
    startYear,
    start: otherStateAt(table, country, startYear, initialInflation),
    endYear,
    params,
    shocks: OTHER_HISTORICAL_SHOCKS,
    workingAge: (year) => otherWorkingAge(table, country, year),
    oilPrice: (year) => requireValue(table, MACRO_INPUT_INDICATORS.oilPrice, year),
    unemploymentAt: (year) => optionalValue(table, otherCountryIds(country).unemployment, year),
    leader: (year) => {
      const leader = leaders.get(year);
      if (leader === undefined) throw new RangeError(`アメリカの ${year} 年の計算がありません`);
      return leader;
    },
  });
}
