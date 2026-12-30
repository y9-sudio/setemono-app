import type {
  BranchPoint,
  DataKind,
  IndicatorSeries,
  ProjectionSeries,
  ProjectionVariant,
  ScenarioDefinition,
} from "@toki/schema";
import { SimulationInputError, type SimulationContext } from "../core/context";
import type { IndicatorValue } from "../core/state";
import {
  indexIndicators,
  macroInputsFromData,
  MACRO_INPUT_INDICATORS,
  optionalValue,
  requireValue,
  type MacroYearInputs,
} from "../macro/inputs";
import { clamp, RATE_LIMITS } from "../macro/limits";
import { COUNTRIES, type Country, type MacroState } from "../macro/model";
import {
  OTHER_COUNTRIES,
  otherCountryIds,
  otherDataEndYear,
  otherStateAt,
  otherWorkingAge,
  runOtherCountry,
  type OtherCountry,
  type OtherCountryRunYear,
  type OtherMacroShock,
} from "../macro/others";
import { OTHER_COUNTRY_SETTINGS, OTHER_HISTORICAL_SHOCKS } from "../macro/others-params";
import {
  exportShareAt,
  exportShareId,
  overseasDemand,
  overseasDemandId,
  overseasImpact,
  repeatedShocks,
  totalOverseasDemand,
  type OverseasDemand,
  type OverseasImpact,
} from "../macro/overseas-demand";
import { DEFAULT_MACRO_PARAMS, type MacroParams } from "../macro/params";
import { HISTORICAL_MACRO_SHOCKS } from "../macro/shocks";
import { effectiveSpillover, spilloverValues } from "../spillover/rules";
import {
  applyInputChanges,
  applyShockChanges,
  changeStartYear,
  futureParams as makeFutureParams,
  macroDataEndYear,
  macroStateAt,
  modelLongRateAt,
  runPath,
  policyResponse,
  scenarioInputs,
  type PathYear,
  type WeightedChange,
} from "./macroPaths";

/**
 * 世界・国・地域の、年ごとの指標の値（P7。DESIGN.md）。1回のシミュレーションで1度だけ作る。
 *
 * - 過去（データのある年）：史実の値（fact）。改変世界モードでは、分岐した年から先の国の経済の指標を
 *   「史実の値 ＋（改変した計算 − 史実の入力の計算）」にする（counterfactual）
 * - 未来：人口は公式推計（projection・extrapolation）、経済はシナリオの仮定でマクロモデルを動かした値（scenario）
 * - 中国・韓国・ドイツの出来事は、輸出を通して日本に届く（P20）。アメリカと3か国の計算は日本に左右されないので、
 *   「日本・アメリカ → 3か国 → 届いた分を足して日本をもう一度」の順に計算する
 * - 波及：検証済みの波及ルール（または架空波及の設定）で、日本の指標の未来を計算する（scenario）
 */

export type LayerName = "world" | Country | OtherCountry;
export type LayerValues = Readonly<Record<LayerName, Readonly<Record<string, IndicatorValue>>>>;

export interface WorldTrack {
  /** 年 → 世界と国（日本・アメリカ・中国・韓国・ドイツ）の指標（手順1） */
  readonly layers: ReadonlyMap<number, LayerValues>;
  /** 年 → 波及で計算した日本の指標（手順2） */
  readonly spillover: ReadonlyMap<number, Readonly<Record<string, IndicatorValue>>>;
  /** 年 → 舞台の市区町村の未来の指標（手順3。実績のない年だけ） */
  readonly region: ReadonlyMap<number, Readonly<Record<string, IndicatorValue>>>;
  /** 使った未来シナリオ（データにないときは undefined：未来の経済は計算しない） */
  readonly scenario: ScenarioDefinition | undefined;
  /** マクロモデルをデータで動かせる最後の年（これより後がモデルの未来） */
  readonly macroDataEndYear: number | undefined;
  /** 改変世界モードで、値が史実と変わり始める年（史実モードでは null） */
  readonly branchYear: number | null;
  /** 年 → 海外の「もしも」が日本の需要と失業率を変えた分（P21。変えていない年はない） */
  readonly overseas: ReadonlyMap<number, OverseasImpact>;
}

const cache = new WeakMap<SimulationContext, WorldTrack>();

/** その計算の世界の値（ctx ごとに1度だけ作って使い回す）。 */
export function worldTrackOf(ctx: SimulationContext): WorldTrack {
  let track = cache.get(ctx);
  if (track === undefined) {
    track = buildWorldTrack(ctx);
    cache.set(ctx, track);
  }
  return track;
}

function layerOf(place: string): LayerName | undefined {
  if (place === "WORLD") return "world";
  return COUNTRY_LAYERS.find((country) => country === place);
}

const COUNTRY_LAYERS: readonly (Country | OtherCountry)[] = [...COUNTRIES, ...OTHER_COUNTRIES];

/** 中国・韓国・ドイツの通しの計算（データがそろわない国はない）。 */
type OtherRuns = Readonly<Partial<Record<OtherCountry, readonly OtherCountryRunYear[]>>>;

type MutableLayers = Record<LayerName, Record<string, IndicatorValue>>;

function lastFactYear(series: IndicatorSeries | undefined): number | undefined {
  const years = (series?.points ?? []).filter((p) => p.kind === "fact").map((p) => p.year);
  return years.length === 0 ? undefined : Math.max(...years);
}

// ---------------------------------------------------------------------------
// マクロモデルの結果を指標にする
// ---------------------------------------------------------------------------

/** 率の指標（その年の値そのもの）。 */
const RATE_IDS = {
  "jp.unemployment_rate": (y: PathYear) => y.outputs.JP.unemployment,
  "us.unemployment_rate": (y: PathYear) => y.outputs.US.unemployment,
  "jp.jgb_10y_yield": (y: PathYear) => y.outputs.JP.longRate,
  "us.treasury_10y_yield": (y: PathYear) => y.outputs.US.longRate,
  "jp.basic_discount_rate": (y: PathYear) => y.inputs.JP.policyRate,
  "us.federal_funds_rate": (y: PathYear) => y.inputs.US.policyRate,
  // 短期プライムレート：政策金利と同じだけ動くとする（ゲームの仮定）
  "jp.short_term_prime_rate": (y: PathYear) => y.inputs.JP.policyRate,
} as const;

/** 比で動く入力（円ドル相場・原油価格）。 */
const RATIO_IDS = {
  "jp.usd_jpy": (y: PathYear) => y.inputs.usdJpy,
  "world.crude_oil_price": (y: PathYear) => y.inputs.oilPriceUsd,
} as const;

/** 水準の指標（伸び率 % を積み上げる）。賃金指数の伸び ＝ 物価上昇率 ＋ 生産年齢人口1人あたりの実質の伸び（ゲームの仮定）。 */
const LEVEL_IDS = {
  "jp.real_gdp": (y: PathYear) => y.outputs.JP.realGrowth,
  "us.real_gdp": (y: PathYear) => y.outputs.US.realGrowth,
  "jp.cpi": (y: PathYear) => y.outputs.JP.inflation,
  "us.cpi": (y: PathYear) => y.outputs.US.inflation,
  "jp.nominal_wage_index": (y: PathYear) =>
    y.outputs.JP.inflation + y.outputs.JP.realGrowth - y.outputs.JP.workingAgeGrowth,
  "jp.household_consumption": (y: PathYear) => y.outputs.JP.inflation,
} as const;

/** 未来シナリオで、モデルから出さない指標（家計の消費は人生モデルが物価で延ばす）。 */
const NOT_IN_SCENARIO = new Set(["jp.household_consumption"]);

function layerForId(id: string): LayerName {
  return layerOf(id.slice(0, id.indexOf(".")).toUpperCase()) ?? "JP";
}

// ---------------------------------------------------------------------------
// 本体
// ---------------------------------------------------------------------------

export function buildWorldTrack(ctx: SimulationContext): WorldTrack {
  const { startYear, endYear } = ctx.initial;
  const indicators = ctx.data.indicators ?? [];
  const seriesById = new Map(indicators.map((series) => [series.id, series]));
  // マクロモデルが使うのは世界・国の指標だけ（市の指標は多いので、表に入れない）
  const table = indexIndicators(indicators.filter(({ place }) => layerOf(place) !== undefined));

  // 1. 史実
  const layers = new Map<number, MutableLayers>();
  for (let year = startYear; year <= endYear; year += 1) {
    layers.set(year, { world: {}, JP: {}, US: {}, CN: {}, KR: {}, DE: {} });
  }
  for (const series of indicators) {
    const layer = layerOf(series.place);
    if (layer === undefined) continue;
    for (const point of series.points) {
      const target = layers.get(point.year);
      if (target !== undefined) target[layer][series.id] = { value: point.value, kind: point.kind };
    }
  }
  const factValue = (id: string, year: number): number | undefined => {
    const point = seriesById.get(id)?.points.find((p) => p.year === year);
    return point?.kind === "fact" ? point.value : undefined;
  };
  const set = (year: number, id: string, value: IndicatorValue): void => {
    const target = layers.get(year);
    if (target !== undefined) target[layerForId(id)][id] = value;
  };
  const get = (year: number, id: string): IndicatorValue | undefined =>
    layers.get(year)?.[layerForId(id)][id];

  const scenario = (ctx.data.scenarios ?? []).find((s) => s.id === ctx.initial.futureScenario);
  const variants: Record<Country | OtherCountry, ProjectionVariant> = {
    JP: scenario?.population.JP ?? "medium",
    US: scenario?.population.US ?? "medium",
    // 中国・韓国・ドイツは、どのシナリオでも国連の中位推計（P19）
    CN: "medium",
    KR: "medium",
    DE: "medium",
  };
  const projections = indexProjections(ctx.data.projections ?? []);

  // 2. 公式の将来推計（実績の最後の年より後だけ）
  for (const [base, byVariant] of projections) {
    const layer = layerOf(byVariant.values().next().value?.series.place ?? "");
    if (layer === undefined || layer === "world") continue;
    const projection = byVariant.get(variants[layer]);
    if (projection === undefined) continue;
    const last = lastFactYear(seriesById.get(base)) ?? Number.NEGATIVE_INFINITY;
    for (const point of projection.series.points) {
      if (point.year > last) set(point.year, base, { value: point.value, kind: point.kind });
    }
  }

  // 3. 未来の経済（シナリオの仮定でマクロモデルを動かす）
  const dataEnd = macroDataEndYear(table);
  const futureParams =
    scenario === undefined ? undefined : makeFutureParams(DEFAULT_MACRO_PARAMS, scenario);
  const paramsFor = (year: number): MacroParams =>
    dataEnd !== undefined && year > dataEnd && futureParams !== undefined
      ? futureParams
      : DEFAULT_MACRO_PARAMS;
  const workingAgePath = (country: Country | OtherCountry, year: number): number | undefined => {
    if (dataEnd === undefined) return undefined;
    const prefix = country.toLowerCase();
    const pop = projections.get(`${prefix}.population`)?.get(variants[country]);
    const share = projections.get(`${prefix}.working_age_share`)?.get(variants[country]);
    const at = (y: number): number | undefined => {
      const p = pop?.series.points.find((point) => point.year === y)?.value;
      const s = share?.series.points.find((point) => point.year === y)?.value;
      return p === undefined || s === undefined ? undefined : (p * s) / 100;
    };
    const now = at(year);
    const anchor = at(dataEnd);
    if (now === undefined || anchor === undefined) return undefined;
    const fact =
      (requireValue(table, `${prefix}.population`, dataEnd) *
        requireValue(table, `${prefix}.working_age_share`, dataEnd)) /
      100;
    return (fact * now) / anchor;
  };
  const canRunFuture =
    scenario !== undefined &&
    dataEnd !== undefined &&
    endYear > dataEnd &&
    workingAgePath("JP", dataEnd + 1) !== undefined &&
    workingAgePath("US", dataEnd + 1) !== undefined;
  const scenarioInputsFor = (year: number, prev: MacroState): MacroYearInputs => {
    if (scenario === undefined || dataEnd === undefined || futureParams === undefined) {
      throw new SimulationInputError("未来シナリオのデータがありません");
    }
    return scenarioInputs(
      year,
      prev,
      scenario,
      futureParams,
      {
        year: dataEnd,
        usdJpy: requireValue(table, MACRO_INPUT_INDICATORS.usdJpy, dataEnd),
        oilPriceUsd: requireValue(table, MACRO_INPUT_INDICATORS.oilPrice, dataEnd),
      },
      workingAgePath,
    );
  };

  /** 中国・韓国・ドイツを、日本・アメリカの計算 path のアメリカと原油を受け取って動かす（P19）。 */
  const runOthers = (
    start: MacroState,
    path: readonly PathYear[],
    shocks: readonly OtherMacroShock[],
  ): OtherRuns => {
    const last = path.at(-1)?.year;
    const out: Partial<Record<OtherCountry, readonly OtherCountryRunYear[]>> = {};
    if (last === undefined || dataEnd === undefined) return out;
    const byYear = new Map(path.map((year) => [year.year, year]));
    const pathAt = (year: number): PathYear => {
      const found = byYear.get(year);
      if (found === undefined) throw new SimulationInputError(`${year} 年の計算がありません`);
      return found;
    };
    for (const country of OTHER_COUNTRIES) {
      // 3か国の実績が、日本・アメリカと同じ年まであるときだけ動かす（推測でつながない。ルール1）
      if (otherDataEndYear(table, country) !== dataEnd) continue;
      if (last > dataEnd && workingAgePath(country, last) === undefined) continue;
      const settings = OTHER_COUNTRY_SETTINGS[country];
      const startYear = Math.max(start.year, settings.startYear);
      if (startYear >= last) continue;
      const anchor = scenario?.macro.inflationAnchor[country] ?? settings.params.inflationAnchor;
      out[country] = runOtherCountry({
        country,
        startYear,
        start: otherStateAt(table, country, startYear, settings.initialInflation),
        endYear: last,
        params: (year) =>
          year > dataEnd ? { ...settings.params, inflationAnchor: anchor } : settings.params,
        shocks,
        workingAge: (year) =>
          (year <= dataEnd
            ? otherWorkingAge(table, country, year)
            : workingAgePath(country, year)) ?? Number.NaN,
        oilPrice: (year) => (year === start.year ? start : pathAt(year)).inputs.oilPriceUsd,
        leader: (year) => ({
          previousProductivityLog: (year - 1 === start.year ? start : pathAt(year - 1).state).US
            .productivityLog,
          productivityGrowth: pathAt(year).outputs.US.productivityGrowth,
          outputGap: pathAt(year).outputs.US.outputGap,
        }),
        unemploymentAt: (year) => optionalValue(table, otherCountryIds(country).unemployment, year),
      });
    }
    return out;
  };
  const strength = ctx.initial.world?.overseasStrength ?? {};
  /**
   * 3か国の景気が日本に届いた計算（P20）。run は、届く幅を受け取って日本・アメリカを通しで計算する関数。
   * アメリカと原油は日本に左右されないので、1回目の計算から3か国を動かし、届く幅を足して計算し直せばよい。
   */
  const withOverseas = (
    start: MacroState,
    run: (demand: (year: number) => number) => PathYear[],
    shocks: readonly OtherMacroShock[],
    baseRuns?: OtherRuns,
  ): { path: PathYear[]; others: OtherRuns; demand: OverseasDemand } => {
    const first = run(() => 0);
    const others = runOthers(start, first, shocks);
    const demand = overseasDemand(table, others, strength, baseRuns);
    const path = demand.size === 0 ? first : run((year) => totalOverseasDemand(demand, year));
    return { path, others, demand };
  };

  if (canRunFuture) {
    const dataEndState = macroStateAt(table, dataEnd);
    const { path, others, demand } = withOverseas(
      dataEndState,
      (added) =>
        runPath(
          dataEndState,
          endYear,
          paramsFor,
          HISTORICAL_MACRO_SHOCKS,
          scenarioInputsFor,
          added,
        ),
      OTHER_HISTORICAL_SHOCKS,
    );
    // 長期金利は、最後の実績の年のモデルの値との差（期間のプレミアムのずれ）をそのまま足して、実績の水準につなぐ
    const longRateOffset = {
      "jp.jgb_10y_yield":
        (factValue("jp.jgb_10y_yield", dataEnd) ?? 0) -
        modelLongRateAt(table, DEFAULT_MACRO_PARAMS, "JP", dataEnd),
      "us.treasury_10y_yield":
        (factValue("us.treasury_10y_yield", dataEnd) ?? 0) -
        modelLongRateAt(table, DEFAULT_MACRO_PARAMS, "US", dataEnd),
    } as Record<string, number>;
    const policyAtEnd = {
      JP: requireValue(table, MACRO_INPUT_INDICATORS.jpPolicyRate, dataEnd),
    };
    for (const [id, rate] of Object.entries(RATE_IDS)) {
      const anchor = factValue(id, dataEnd);
      if (anchor === undefined) continue;
      for (const year of path) {
        let value = rate(year);
        if (id === "jp.short_term_prime_rate") value = anchor + (value - policyAtEnd.JP);
        else value += longRateOffset[id] ?? 0;
        set(year.year, id, { value, kind: "scenario" });
      }
    }
    for (const [id, ratio] of Object.entries(RATIO_IDS)) {
      for (const year of path) set(year.year, id, { value: ratio(year), kind: "scenario" });
    }
    for (const [id, growth] of Object.entries(LEVEL_IDS)) {
      if (NOT_IN_SCENARIO.has(id)) continue;
      let level = factValue(id, dataEnd);
      if (level === undefined) continue;
      for (const year of path) {
        level *= Math.exp(growth(year) / 100);
        set(year.year, id, { value: level, kind: "scenario" });
      }
    }

    // 中国・韓国・ドイツ（P19）と、日本に届く幅（P20）
    for (const country of OTHER_COUNTRIES) {
      const ids = otherCountryIds(country);
      let gdp = factValue(ids.gdp, dataEnd) ?? Number.NaN;
      let cpi = factValue(ids.cpi, dataEnd) ?? Number.NaN;
      for (const { year, outputs } of others[country] ?? []) {
        gdp *= Math.exp(outputs.realGrowth / 100);
        cpi *= Math.exp(outputs.inflation / 100);
        set(year, ids.gdp, { value: gdp, kind: "scenario" });
        set(year, ids.cpi, { value: cpi, kind: "scenario" });
        if (outputs.unemployment !== undefined) {
          set(year, ids.unemployment, { value: outputs.unemployment, kind: "scenario" });
        }
        const effect = demand.get(year)?.[country];
        const share = exportShareAt(table, country, year);
        if (effect === undefined || share === undefined) continue;
        set(year, overseasDemandId(country), { value: effect, kind: "scenario" });
        if (factValue(exportShareId(country), year) === undefined) {
          set(year, exportShareId(country), { value: share, kind: "scenario" });
        }
      }
    }
  }

  // 4. 改変世界：分岐した年から先は、史実（未来はシナリオ）の値 ＋（改変した計算 − 改変しない計算）
  let branchYear: number | null = null;
  let overseas: ReadonlyMap<number, OverseasImpact> = new Map();
  if (ctx.initial.mode === "counterfactual") {
    const changes = resolveChanges(ctx);
    if (changes.length === 0) {
      throw new SimulationInputError("改変世界モードには分岐点か入力の書き換えが必要です");
    }
    if (dataEnd === undefined) {
      throw new SimulationInputError("改変世界モードに必要なマクロモデルのデータがありません");
    }
    const branch = Math.min(...changes.map((c) => c.start));
    branchYear = branch;
    const earliest = (table.get(MACRO_INPUT_INDICATORS.oilPrice)?.keys().next().value ?? 1960) + 2;
    if (branch < earliest) {
      throw new SimulationInputError(`改変世界の分岐は ${earliest} 年以降にしてください`);
    }
    const start = macroStateAt(table, Math.min(branch - 1, dataEnd));
    const last = canRunFuture ? endYear : Math.min(endYear, dataEnd);
    const baseInputs = (year: number, prev: MacroState): MacroYearInputs =>
      year <= dataEnd ? macroInputsFromData(table, year) : scenarioInputsFor(year, prev);
    const weighted = changes.map((c) => c.weighted);
    const baseRun = withOverseas(
      start,
      (added) => runPath(start, last, paramsFor, HISTORICAL_MACRO_SHOCKS, baseInputs, added),
      OTHER_HISTORICAL_SHOCKS,
    );
    const base = baseRun.path;
    const baseStates = new Map(base.map((y) => [y.year, y.state]));
    baseStates.set(start.year, start);
    // 書き換えた年の政策金利には、反応を足さない（書き換えた値をそのまま使う）
    const editedPolicy = (country: Country, year: number): boolean =>
      weighted.some(
        ({ change }) =>
          (change.kind === "add" || change.kind === "set_level") &&
          change.input === (country === "JP" ? "jp_policy_rate" : "us_policy_rate") &&
          year >= change.from &&
          year <= change.to,
      );
    const alteredInputs = (year: number, prev: MacroState): MacroYearInputs => {
      const inputs = applyInputChanges(baseInputs(year, prev), weighted, table);
      const basePrev = baseStates.get(year - 1);
      if (year > dataEnd || basePrev === undefined) return inputs;
      const respond = (country: Country): number => {
        const rate = inputs[country].policyRate;
        if (editedPolicy(country, year)) return rate;
        const id =
          country === "JP"
            ? MACRO_INPUT_INDICATORS.jpPolicyRate
            : MACRO_INPUT_INDICATORS.usPolicyRate;
        const cap = maxAnnualChange(seriesById.get(id)) ?? 0;
        return Math.max(Math.min(rate, 0), rate + policyResponse(prev, basePrev, country, cap));
      };
      return {
        ...inputs,
        JP: { ...inputs.JP, policyRate: respond("JP") },
        US: { ...inputs.US, policyRate: respond("US") },
      };
    };
    const alteredShocks = applyShockChanges(HISTORICAL_MACRO_SHOCKS, weighted);
    const alteredRun = withOverseas(
      start,
      (added) => runPath(start, last, paramsFor, alteredShocks, alteredInputs, added),
      [
        ...applyShockChanges(OTHER_HISTORICAL_SHOCKS, weighted),
        ...repeatedShocks(OTHER_HISTORICAL_SHOCKS, weighted),
      ],
      baseRun.others,
    );
    const altered = alteredRun.path;
    // 分岐した年から先の、2本の計算の組（分岐の年が計算の範囲より後なら空：何も変わらない）
    const pairs = base.flatMap((b, i) => {
      const a = altered[i];
      return a !== undefined && b.year >= branch ? [{ year: b.year, base: b, altered: a }] : [];
    });
    overseas = overseasImpact(
      pairs.map(({ year, base: b, altered: a }) => ({
        year,
        usGap: a.outputs.US.outputGap - b.outputs.US.outputGap,
        exports:
          totalOverseasDemand(alteredRun.demand, year) - totalOverseasDemand(baseRun.demand, year),
      })),
      paramsFor,
    );
    const counterfactual = (value: number): IndicatorValue => ({ value, kind: "counterfactual" });
    for (const [id, rate] of Object.entries(RATE_IDS)) {
      for (const pair of pairs) {
        const ref = get(pair.year, id);
        if (ref === undefined) continue;
        let value = ref.value + rate(pair.altered) - rate(pair.base);
        if (id.endsWith("unemployment_rate")) {
          value = clamp(value, RATE_LIMITS.unemployment.min, RATE_LIMITS.unemployment.max);
        }
        set(pair.year, id, counterfactual(value));
      }
    }
    for (const [id, ratio] of Object.entries(RATIO_IDS)) {
      for (const pair of pairs) {
        const ref = get(pair.year, id);
        if (ref === undefined) continue;
        set(pair.year, id, counterfactual((ref.value * ratio(pair.altered)) / ratio(pair.base)));
      }
    }
    for (const [id, growth] of Object.entries(LEVEL_IDS)) {
      let gap = 0;
      for (const pair of pairs) {
        gap += growth(pair.altered) - growth(pair.base);
        const ref = get(pair.year, id);
        if (ref === undefined) continue;
        set(pair.year, id, counterfactual(ref.value * Math.exp(gap / 100)));
      }
    }
    // 中国・韓国・ドイツ（P20）：計算が変わった最初の年から先だけを改変の値にする（それより前は史実・シナリオのまま）
    for (const country of OTHER_COUNTRIES) {
      const ids = otherCountryIds(country);
      const baseYears = new Map((baseRun.others[country] ?? []).map((y) => [y.year, y.outputs]));
      let changed = false;
      let gdpGap = 0;
      let cpiGap = 0;
      for (const { year, outputs } of alteredRun.others[country] ?? []) {
        const before = baseYears.get(year);
        if (before === undefined || year < branch) continue;
        changed ||=
          outputs.realGrowth !== before.realGrowth || outputs.inflation !== before.inflation;
        if (!changed) continue;
        gdpGap += outputs.realGrowth - before.realGrowth;
        cpiGap += outputs.inflation - before.inflation;
        const change = (id: string, apply: (value: number) => number): void => {
          const ref = get(year, id);
          if (ref !== undefined) set(year, id, counterfactual(apply(ref.value)));
        };
        change(ids.gdp, (value) => value * Math.exp(gdpGap / 100));
        change(ids.cpi, (value) => value * Math.exp(cpiGap / 100));
        const { min, max } = RATE_LIMITS.unemployment;
        const now = outputs.unemployment;
        const then = before.unemployment;
        if (now !== undefined && then !== undefined) {
          change(ids.unemployment, (value) => clamp(value + now - then, min, max));
        }
        const effect = alteredRun.demand.get(year)?.[country];
        if (effect !== undefined) set(year, overseasDemandId(country), counterfactual(effect));
      }
    }
  }

  // 5. 波及（日本の指標の未来）
  const spillover = spilloverValues(
    effectiveSpillover(ctx.data.spilloverRules ?? [], ctx.initial.world?.spillover),
    {
      japanLastFact: (id) => {
        const year = lastFactYear(seriesById.get(id));
        const value = year === undefined ? undefined : factValue(id, year);
        return year === undefined || value === undefined ? undefined : { year, value };
      },
      japanMaxAnnualChange: (id) => maxAnnualChange(seriesById.get(id)),
      japanUnit: (id) => seriesById.get(id)?.unit,
      japanHasOtherValue: (id, year) => {
        const value = get(year, id);
        return value !== undefined && value.kind !== "fact";
      },
      usValue: (id, year) => get(year, id)?.value ?? factValue(id, year),
      endYear,
    },
  );

  // 6. 舞台の市区町村の未来
  const region = regionFuture(ctx, seriesById, projections, variants.JP);
  addTownEconomyFuture(ctx, region, factValue, seriesById, (year) => get(year, "jp.cpi")?.value);

  return {
    layers,
    spillover,
    region,
    scenario,
    macroDataEndYear: dataEnd,
    branchYear,
    overseas,
  };
}

function maxAnnualChange(series: IndicatorSeries | undefined): number | undefined {
  const facts = (series?.points ?? [])
    .filter((p) => p.kind === "fact")
    .toSorted((a, b) => a.year - b.year);
  let max: number | undefined;
  for (const [i, b] of facts.entries()) {
    const a = facts[i - 1];
    if (a === undefined || b.year !== a.year + 1) continue;
    const change = Math.abs(b.value - a.value);
    max = max === undefined ? change : Math.max(max, change);
  }
  return max;
}

function indexProjections(
  projections: readonly ProjectionSeries[],
): Map<string, Map<ProjectionVariant, ProjectionSeries>> {
  const out = new Map<string, Map<ProjectionVariant, ProjectionSeries>>();
  for (const projection of projections) {
    const byVariant =
      out.get(projection.baseIndicator) ?? new Map<ProjectionVariant, ProjectionSeries>();
    byVariant.set(projection.variant, projection);
    out.set(projection.baseIndicator, byVariant);
  }
  return out;
}

interface ResolvedChange {
  readonly weighted: WeightedChange;
  readonly start: number;
}

/** 選んだ分岐点（強さつき）と入力の書き換え（強さ1）を、変更の一覧にする。 */
function resolveChanges(ctx: SimulationContext): ResolvedChange[] {
  const byId = new Map<string, BranchPoint>((ctx.data.branchPoints ?? []).map((b) => [b.id, b]));
  const out: ResolvedChange[] = [];
  for (const { id, strength } of ctx.initial.world?.branchPoints ?? []) {
    const point = byId.get(id);
    if (point === undefined) throw new SimulationInputError(`分岐点 ${id} がデータにありません`);
    for (const change of point.changes) {
      out.push({ weighted: { change, strength }, start: changeStartYear(change, point.year) });
    }
  }
  for (const edit of ctx.initial.world?.inputEdits ?? []) {
    out.push({ weighted: { change: edit, strength: 1 }, start: edit.from });
  }
  return out;
}

/**
 * 舞台の市区町村の未来の指標。地域別推計（1本だけ）を使い、日本のシナリオが中位でないときは、
 * 全国の推計の差（人口は比、割合は差）を足す（ゲームの仮定。種類は scenario）。
 */
function regionFuture(
  ctx: SimulationContext,
  seriesById: ReadonlyMap<string, IndicatorSeries>,
  projections: ReadonlyMap<string, ReadonlyMap<ProjectionVariant, ProjectionSeries>>,
  variant: ProjectionVariant,
): Map<number, Record<string, IndicatorValue>> {
  const out = new Map<number, Record<string, IndicatorValue>>();
  const place = ctx.initial.homePlace;
  const nationalAt = (base: string, v: ProjectionVariant, year: number): number | undefined =>
    projections
      .get(base)
      ?.get(v)
      ?.series.points.find((p) => p.year === year)?.value;
  const national = (key: string, v: ProjectionVariant, year: number): number | undefined => {
    if (key !== "child_population_share") return nationalAt(`jp.${key}`, v, year);
    const aging = nationalAt("jp.aging_rate", v, year);
    const working = nationalAt("jp.working_age_share", v, year);
    return aging === undefined || working === undefined ? undefined : 100 - aging - working;
  };
  for (const [base, byVariant] of projections) {
    const projection = byVariant.get("medium");
    if (projection === undefined || projection.series.place !== place) continue;
    const key = base.slice(base.indexOf(".") + 1);
    const last = lastFactYear(seriesById.get(base)) ?? Number.NEGATIVE_INFINITY;
    for (const point of projection.series.points) {
      if (
        point.year <= last ||
        point.year < ctx.initial.startYear ||
        point.year > ctx.initial.endYear
      )
        continue;
      let value: IndicatorValue = { value: point.value, kind: point.kind };
      if (variant !== "medium") {
        const alt = national(key, variant, point.year);
        const mid = national(key, "medium", point.year);
        if (alt === undefined || mid === undefined) continue;
        const scaled = key === "population" ? point.value * (alt / mid) : point.value + (alt - mid);
        value = { value: scaled, kind: "scenario" satisfies DataKind };
      }
      const values = out.get(point.year) ?? {};
      values[base] = value;
      out.set(point.year, values);
    }
  }
  return out;
}

/**
 * 舞台の街の、工場で働く人の数と小売の売り上げの未来（P21。種類は scenario）。人口の推計のある年だけ。
 * - 工場で働く人：生産年齢人口（15〜64歳）1人あたりの数が、最後の実績のまま続くとする
 * - 小売の売り上げ：住民1人あたりの売り上げが、物価と同じ率で動くとする
 */
function addTownEconomyFuture(
  ctx: SimulationContext,
  region: Map<number, Record<string, IndicatorValue>>,
  factValue: (id: string, year: number) => number | undefined,
  seriesById: ReadonlyMap<string, IndicatorSeries>,
  cpi: (year: number) => number | undefined,
): void {
  const prefix = ctx.initial.homePlace.toLowerCase();
  const id = (key: string): string => `${prefix}.${key}`;
  const workersId = id("manufacturing_workers");
  const retailId = id("retail_sales_since_2012");
  const workersYear = lastFactYear(seriesById.get(workersId));
  const retailYear = lastFactYear(seriesById.get(retailId));
  const censusYear = lastFactYear(seriesById.get(id("working_age_share")));
  const workingAge = (population?: number, share?: number): number | undefined =>
    population === undefined || share === undefined ? undefined : population * share;
  const workers = workersYear === undefined ? undefined : factValue(workersId, workersYear);
  const workersBase =
    censusYear === undefined
      ? undefined
      : workingAge(
          factValue(id("population"), censusYear),
          factValue(id("working_age_share"), censusYear),
        );
  // 調査の年の前の年の、1年間の売り上げ（2021年の調査は2020年の分）
  const salesYear = retailYear === undefined ? undefined : retailYear - 1;
  const retail = retailYear === undefined ? undefined : factValue(retailId, retailYear);
  const retailPopulation =
    salesYear === undefined ? undefined : factValue(id("population"), salesYear);
  const retailCpi = salesYear === undefined ? undefined : factValue("jp.cpi", salesYear);
  for (const [year, values] of region) {
    const population = values[id("population")]?.value;
    const now = workingAge(population, values[id("working_age_share")]?.value);
    if (workers !== undefined && workersBase !== undefined && now !== undefined) {
      values[workersId] = { value: (workers * now) / workersBase, kind: "scenario" };
    }
    const price = cpi(year);
    if (
      retail !== undefined &&
      retailPopulation !== undefined &&
      retailCpi !== undefined &&
      population !== undefined &&
      price !== undefined
    ) {
      values[retailId] = {
        value: (retail * population * price) / (retailPopulation * retailCpi),
        kind: "scenario",
      };
    }
  }
}
