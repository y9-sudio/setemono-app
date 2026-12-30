import type { BranchChange, MacroInputKey, ScenarioDefinition } from "@toki/schema";
import { SimulationInputError } from "../core/context";
import {
  macroInputsFromData,
  MACRO_INPUT_INDICATORS,
  requireValue,
  type IndicatorTable,
  type MacroYearInputs,
} from "../macro/inputs";
import { RATE_LIMITS } from "../macro/limits";
import {
  COUNTRIES,
  stepMacro,
  type Country,
  type CountryOutputs,
  type CountryState,
  type MacroShock,
  type MacroState,
} from "../macro/model";
import type { MacroParams } from "../macro/params";

/**
 * 未来シナリオと改変世界のための、マクロモデルの通しの計算（P7。DESIGN.md）。
 * 純粋な関数だけで書く（ルール3・6）。
 */

/** 状態（生産性・物価・失業率）と入力に使う指標。どれかが欠けるとマクロモデルを動かさない。 */
export const MACRO_LEVEL_INDICATORS = {
  JP: {
    gdp: "jp.real_gdp",
    ppp: "jp.real_gdp_ppp",
    cpi: "jp.cpi",
    unemployment: "jp.unemployment_rate",
  },
  US: {
    gdp: "us.real_gdp",
    ppp: "us.real_gdp_ppp",
    cpi: "us.cpi",
    unemployment: "us.unemployment_rate",
  },
} as const;

const POPULATION = { JP: "jp.population", US: "us.population" } as const;
const WORKING_AGE_SHARE = { JP: "jp.working_age_share", US: "us.working_age_share" } as const;

function lastYearOf(table: IndicatorTable, id: string): number | undefined {
  const years = table.get(id);
  if (years === undefined || years.size === 0) return undefined;
  return Math.max(...years.keys());
}

/**
 * マクロモデルを動かせる最後の年（入力と状態の指標がそろっている最後の年）。
 * 購買力平価の実質GDP（Penn World Table）は、この年より前で終わっていてよい（実質GDPの伸びでつなぐ）。
 * 必要な指標がないデータ（テスト用の小さなデータなど）では undefined。
 */
export function macroDataEndYear(table: IndicatorTable): number | undefined {
  const ids = [
    ...Object.values(MACRO_INPUT_INDICATORS),
    ...COUNTRIES.flatMap((c) => [
      MACRO_LEVEL_INDICATORS[c].gdp,
      MACRO_LEVEL_INDICATORS[c].cpi,
      MACRO_LEVEL_INDICATORS[c].unemployment,
    ]),
  ];
  const lasts = ids.map((id) => lastYearOf(table, id));
  if (lasts.some((year) => year === undefined)) return undefined;
  if (COUNTRIES.some((c) => lastYearOf(table, MACRO_LEVEL_INDICATORS[c].ppp) === undefined)) {
    return undefined;
  }
  return Math.min(...(lasts as number[]));
}

function workingAge(table: IndicatorTable, country: Country, year: number): number {
  return (
    (requireValue(table, POPULATION[country], year) *
      requireValue(table, WORKING_AGE_SHARE[country], year)) /
    100
  );
}

/** 生産年齢人口1人あたりの生産性の対数。購買力平価のない年は、最後の値から実質GDPの伸びでつなぐ。 */
export function productivityLogAt(table: IndicatorTable, country: Country, year: number): number {
  const ids = MACRO_LEVEL_INDICATORS[country];
  const pppYears = [...(table.get(ids.ppp)?.keys() ?? [])].filter((y) => y <= year);
  if (pppYears.length === 0) {
    throw new SimulationInputError(`${ids.ppp} に ${year} 年以前の値がありません`);
  }
  const base = Math.max(...pppYears);
  const atBase = Math.log(
    (requireValue(table, ids.ppp, base) * 1e6) / workingAge(table, country, base),
  );
  if (base === year) return atBase;
  return (
    atBase +
    Math.log(requireValue(table, ids.gdp, year) / requireValue(table, ids.gdp, base)) -
    Math.log(workingAge(table, country, year) / workingAge(table, country, base))
  );
}

/**
 * year の年の終わりの状態をデータから作る（macro/run.ts の macroStateFromData と同じ考え方）。
 * 需給のずれ・実質金利と中立の金利の差は 0 から始める（モデルの仮定）。
 */
export function macroStateAt(table: IndicatorTable, year: number): MacroState {
  const countryState = (country: Country): CountryState => {
    const ids = MACRO_LEVEL_INDICATORS[country];
    const cpi = requireValue(table, ids.cpi, year);
    const previousCpi = requireValue(table, ids.cpi, year - 1);
    const unemployment = requireValue(table, ids.unemployment, year);
    return {
      productivityLog: productivityLogAt(table, country, year),
      outputGap: 0,
      inflation: 100 * Math.log(cpi / previousCpi),
      unemployment,
      structuralUnemployment: unemployment,
      realRateGap: 0,
    };
  };
  return {
    year,
    inputs: macroInputsFromData(table, year),
    JP: countryState("JP"),
    US: countryState("US"),
  };
}

/** シナリオの生産性の仮定を、モデルの設定値に足す。 */
export function scenarioParams(params: MacroParams, scenario: ScenarioDefinition): MacroParams {
  const shift = scenario.macro.productivityShift;
  return {
    US: {
      ...params.US,
      trendProductivityGrowth: params.US.trendProductivityGrowth + shift.US,
    },
    JP: {
      ...params.JP,
      extraProductivityGrowth: (params.JP.extraProductivityGrowth ?? 0) + shift.JP,
    },
  };
}

/** 未来の年の設定値：生産性の仮定を足し、長い目で見た物価上昇率をシナリオの値にする。 */
export function futureParams(params: MacroParams, scenario: ScenarioDefinition): MacroParams {
  const shifted = scenarioParams(params, scenario);
  const anchor = scenario.macro.inflationAnchor;
  return {
    US: { ...shifted.US, inflationAnchor: anchor.US },
    JP: { ...shifted.JP, inflationAnchor: anchor.JP },
  };
}

/** 未来の生産年齢人口：公式推計の伸びを、最後の実績の水準につなぐ。 */
export type WorkingAgePath = (country: Country, year: number) => number | undefined;

/**
 * 未来の年の外生の入力（シナリオの仮定）。prev はその前の年の終わりの状態。
 * 政策金利は、中立の金利（中立の実質金利＋期待物価上昇率）との差を毎年 adjustment の割合だけ縮める。
 */
export function scenarioInputs(
  year: number,
  prev: MacroState,
  scenario: ScenarioDefinition,
  params: MacroParams,
  dataEnd: { readonly year: number; readonly usdJpy: number; readonly oilPriceUsd: number },
  workingAgePath: WorkingAgePath,
): MacroYearInputs {
  const wap = (country: Country): number => {
    const value = workingAgePath(country, year);
    if (value === undefined) {
      throw new SimulationInputError(
        `${country} の ${year} 年の生産年齢人口（将来推計）がありません`,
      );
    }
    return value;
  };
  const { usdJpy, oilPrice, policyRate } = scenario.macro;
  const fxSpan = Math.max(1, usdJpy.reachYear - dataEnd.year);
  const fxStep = Math.min(year - dataEnd.year, fxSpan) / fxSpan;
  const fx = dataEnd.usdJpy * (usdJpy.target / dataEnd.usdJpy) ** fxStep;

  const productivityGap = prev.JP.productivityLog - prev.US.productivityLog;
  const productivityGrowth: Record<Country, number> = {
    US: params.US.trendProductivityGrowth,
    JP:
      params.US.trendProductivityGrowth +
      params.JP.catchUpSpeed * 100 * (Math.log(params.JP.catchUpCeiling) - productivityGap) +
      (params.JP.extraProductivityGrowth ?? 0),
  };
  const policy = (country: Country): number => {
    const p = params[country];
    const growth = 100 * Math.log(wap(country) / prev.inputs[country].workingAgePopulation);
    const expected =
      p.expectationPersistence * prev[country].inflation +
      (1 - p.expectationPersistence) * p.inflationAnchor;
    const neutral =
      p.neutralRateBase + p.neutralRateGrowthLink * (growth + productivityGrowth[country]);
    const current = prev.inputs[country].policyRate;
    return Math.max(
      policyRate.floor,
      current + policyRate.adjustment * (neutral + expected - current),
    );
  };
  return {
    year,
    oilPriceUsd: dataEnd.oilPriceUsd * (1 + oilPrice.annualChange / 100) ** (year - dataEnd.year),
    usdJpy: fx,
    JP: { workingAgePopulation: wap("JP"), policyRate: policy("JP") },
    US: { workingAgePopulation: wap("US"), policyRate: policy("US") },
  };
}

// ---------------------------------------------------------------------------
// 改変（分岐点・入力の書き換え）
// ---------------------------------------------------------------------------

/** 強さ（0〜1）つきの変更。 */
export interface WeightedChange {
  readonly change: BranchChange;
  readonly strength: number;
}

const INPUT_GET: Record<MacroInputKey, (inputs: MacroYearInputs) => number> = {
  jp_policy_rate: (i) => i.JP.policyRate,
  us_policy_rate: (i) => i.US.policyRate,
  usd_jpy: (i) => i.usdJpy,
  oil_price: (i) => i.oilPriceUsd,
};

function withInput(inputs: MacroYearInputs, key: MacroInputKey, value: number): MacroYearInputs {
  switch (key) {
    case "jp_policy_rate":
      return { ...inputs, JP: { ...inputs.JP, policyRate: value } };
    case "us_policy_rate":
      return { ...inputs, US: { ...inputs.US, policyRate: value } };
    case "usd_jpy":
      return { ...inputs, usdJpy: value };
    case "oil_price":
      return { ...inputs, oilPriceUsd: value };
  }
}

const DATA_ID: Record<MacroInputKey, string> = {
  jp_policy_rate: MACRO_INPUT_INDICATORS.jpPolicyRate,
  us_policy_rate: MACRO_INPUT_INDICATORS.usPolicyRate,
  usd_jpy: MACRO_INPUT_INDICATORS.usdJpy,
  oil_price: MACRO_INPUT_INDICATORS.oilPrice,
};

/** 分岐の最初の年（値が史実と変わる最初の年）。 */
export function changeStartYear(change: BranchChange, branchYear: number): number {
  switch (change.kind) {
    case "add":
    case "set_level":
      return change.from;
    case "remove_jump":
      return change.from + 1;
    case "remove_shocks":
      return branchYear;
    case "repeat_shock":
      return change.year;
  }
}

/** 改変を入力に当てる。base は改変しなかったときの入力（過去は史実、未来はシナリオ）。 */
export function applyInputChanges(
  base: MacroYearInputs,
  changes: readonly WeightedChange[],
  table: IndicatorTable,
): MacroYearInputs {
  let inputs = base;
  const year = base.year;
  for (const { change, strength } of changes) {
    if (change.kind === "remove_shocks" || change.kind === "repeat_shock") continue;
    const current = INPUT_GET[change.input](inputs);
    let next = current;
    if (change.kind === "add" && year >= change.from && year <= change.to) {
      next = current + strength * change.value;
    } else if (change.kind === "set_level" && year >= change.from && year <= change.to) {
      next = current + strength * (change.value - current);
    } else if (change.kind === "remove_jump" && year > change.from) {
      const id = DATA_ID[change.input];
      const fromValue = requireValue(table, id, change.from);
      const toValue = requireValue(table, id, change.to);
      next =
        year <= change.to
          ? current * (fromValue / current) ** strength
          : current * (fromValue / toValue) ** strength;
    }
    inputs = withInput(inputs, change.input, next);
  }
  return inputs;
}

/** 出来事のずれを外す（強さ s なら、ずれの大きさを (1 − s) 倍にする）。 */
export function applyShockChanges<T extends Pick<MacroShock, "eventCardId" | "size">>(
  shocks: readonly T[],
  changes: readonly WeightedChange[],
): T[] {
  return shocks.map((shock) => {
    const keep = changes.reduce(
      (factor, { change, strength }) =>
        change.kind === "remove_shocks" && change.eventCardIds.includes(shock.eventCardId)
          ? factor * (1 - strength)
          : factor,
      1,
    );
    return keep === 1 ? shock : { ...shock, size: shock.size * keep };
  });
}

// ---------------------------------------------------------------------------
// 通しの計算
// ---------------------------------------------------------------------------

export interface PathYear {
  readonly year: number;
  readonly inputs: MacroYearInputs;
  readonly outputs: Readonly<Record<Country, CountryOutputs>>;
  /** その年の終わりの状態 */
  readonly state: MacroState;
}

/**
 * start の翌年から endYear まで、1年ずつ計算する。inputsFor は前の年の終わりの状態から、その年の入力を作る。
 * paramsFor はその年に使う設定値（過去は史実に当てはめた値、未来はシナリオの仮定を足した値）。
 * overseasDemand は、海外の景気が日本の需給のずれに足す幅（%。P20）。
 */
export function runPath(
  start: MacroState,
  endYear: number,
  paramsFor: (year: number) => MacroParams,
  shocks: readonly MacroShock[],
  inputsFor: (year: number, prev: MacroState) => MacroYearInputs,
  overseasDemand: (year: number) => number = () => 0,
): PathYear[] {
  const out: PathYear[] = [];
  let state = start;
  for (let year = start.year + 1; year <= endYear; year += 1) {
    const inputs = inputsFor(year, state);
    const step = stepMacro(
      state,
      inputs,
      paramsFor(year),
      shocks,
      RATE_LIMITS,
      overseasDemand(year),
    );
    out.push({ year, inputs, outputs: step.outputs, state: step.state });
    state = step.state;
  }
  return out;
}

/**
 * 最後の実績の年の、モデルの式で計算した長期金利（未来の長期金利を実績の水準につなぐための基準）。
 * その年の生産性と生産年齢人口の伸び・前年の物価上昇率は、データから計算する。
 */
export function modelLongRateAt(
  table: IndicatorTable,
  params: MacroParams,
  country: Country,
  year: number,
): number {
  const p = params[country];
  const ids = MACRO_LEVEL_INDICATORS[country];
  const productivityGrowth =
    100 * (productivityLogAt(table, country, year) - productivityLogAt(table, country, year - 1));
  const wapGrowth =
    100 * Math.log(workingAge(table, country, year) / workingAge(table, country, year - 1));
  const previousInflation =
    100 * Math.log(requireValue(table, ids.cpi, year - 1) / requireValue(table, ids.cpi, year - 2));
  const expected =
    p.expectationPersistence * previousInflation +
    (1 - p.expectationPersistence) * p.inflationAnchor;
  const neutral = p.neutralRateBase + p.neutralRateGrowthLink * (wapGrowth + productivityGrowth);
  const policy = requireValue(
    table,
    country === "JP" ? MACRO_INPUT_INDICATORS.jpPolicyRate : MACRO_INPUT_INDICATORS.usPolicyRate,
    year,
  );
  return (
    p.termPremium +
    p.longRatePolicyWeight * policy +
    (1 - p.longRatePolicyWeight) * (neutral + expected)
  );
}

/**
 * 改変世界の過去の年の政策金利の反応（ゲームの仮定。DESIGN.md）。史実の政策金利はデータの値なので、そのままでは
 * 改変した世界の中央銀行が物価や景気の違いに反応しない。前の年の物価上昇率と需給のずれが、改変しない計算と
 * どれだけ違うかに応じて、史実の政策金利に足す（テイラー・ルールの係数：物価 1.5、需給のずれ 0.5）。
 * 足す幅は、その国の政策金利の実績でいちばん大きかった1年の変化までにする（ルール5）。
 */
export const COUNTERFACTUAL_POLICY_RESPONSE = { inflation: 1.5, outputGap: 0.5 } as const;

export function policyResponse(
  altered: MacroState,
  base: MacroState,
  country: Country,
  maxChange: number,
): number {
  const r = COUNTERFACTUAL_POLICY_RESPONSE;
  const response =
    r.inflation * (altered[country].inflation - base[country].inflation) +
    r.outputGap * (altered[country].outputGap - base[country].outputGap);
  return Math.max(-maxChange, Math.min(maxChange, response));
}
