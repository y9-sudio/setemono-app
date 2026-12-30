import { SimulationInputError } from "../core/context";
import { optionalValue, requireValue, type IndicatorTable } from "./inputs";
import { clamp, clampChange, RATE_LIMITS, type RateLimits } from "./limits";

/**
 * 中国・韓国・ドイツの国レベルの小さなマクロモデル（P19。DESIGN.md「中国・韓国・ドイツ」）。
 *
 * 日本・アメリカのモデル（model.ts）の計算のあとに、その結果（アメリカの生産性と需給のずれ）と原油価格を受け取って
 * 1国ずつ計算する。日本・アメリカの動きには左右されない（日本からの影響は計算しない）。
 * 3か国の景気は、輸出を通して日本に届く（P20。overseas-demand.ts）。アメリカには返さない。
 * 政策金利・為替・長期金利は扱わない（3か国で同じ定義の長い系列がないため）。
 * 純粋な関数だけで書く（ルール3・6）。
 */
export type OtherCountry = "CN" | "KR" | "DE";
export const OTHER_COUNTRIES: readonly OtherCountry[] = ["CN", "KR", "DE"];

/** 当てはめた設定値（事実ではない。ルール2）。記号と意味は params.ts の CountryParams と同じ。 */
export interface OtherCountryParams {
  /** 追いつきの速さ：アメリカとの生産性の差（対数）1 あたり、1年で縮まる割合 */
  readonly catchUpSpeed: number;
  /** 追いつきの上限：生産性がアメリカの何倍まで近づくか（0〜1） */
  readonly catchUpCeiling: number;
  readonly expectationPersistence: number;
  readonly inflationAnchor: number;
  readonly gapPersistence: number;
  /** アメリカの需給のずれ 1% が、自国の需給のずれに足す幅（%） */
  readonly foreignGapEffect: number;
  readonly oilDemandEffect: number;
  readonly phillipsSlope: number;
  readonly oilPricePassThrough: number;
  readonly hysteresis: number;
  readonly okunCoefficient: number;
}

export interface OtherCountryState {
  readonly productivityLog: number;
  readonly outputGap: number;
  /** 需給のずれのうち、その国だけの事情（出来事によるずれとその名残り）の分（%。P20） */
  readonly ownGap: number;
  readonly inflation: number;
  /** 失業率（%）。統計が始まる前の年は undefined */
  readonly unemployment: number | undefined;
  readonly structuralUnemployment: number | undefined;
}

export interface OtherCountryOutputs {
  readonly realGrowth: number;
  readonly potentialGrowth: number;
  readonly workingAgeGrowth: number;
  readonly productivityGrowth: number;
  readonly outputGap: number;
  readonly ownGap: number;
  readonly inflation: number;
  readonly unemployment: number | undefined;
  /** 変化の速さの上限で止めた項目（ルール5）。ふつうは空 */
  readonly limited: readonly string[];
}

/** 1年分の、外から受け取る値。 */
export interface OtherCountryInputs {
  readonly year: number;
  /** 生産年齢人口の伸び（%、対数） */
  readonly workingAgeGrowth: number;
  /** 原油（ドル建て）の変化（%、対数） */
  readonly oilChange: number;
  /** アメリカの、前の年の終わりの生産性（対数）と、その年の生産性の伸び・需給のずれ（%） */
  readonly leader: {
    readonly previousProductivityLog: number;
    readonly productivityGrowth: number;
    readonly outputGap: number;
  };
}

/**
 * 出来事によるずれ（出典つきの事実カードにひも付ける。大きさはモデルの設定値）。
 * year から untilYear まで（書かなければ year の1年だけ）、毎年 size を足す。
 * - demand：需給のずれ（%）／price：物価上昇率（%ポイント）
 * - productivity：生産性の伸び（%ポイント）／unemployment：構造的な失業率（%ポイント）
 */
export interface OtherMacroShock {
  readonly eventCardId: string;
  readonly country: OtherCountry;
  readonly year: number;
  readonly untilYear?: number;
  readonly target: "demand" | "price" | "productivity" | "unemployment";
  readonly size: number;
}

export function stepOtherCountry(
  country: OtherCountry,
  prev: OtherCountryState,
  inputs: OtherCountryInputs,
  p: OtherCountryParams,
  shocks: readonly OtherMacroShock[] = [],
  limits: RateLimits = RATE_LIMITS,
): { readonly state: OtherCountryState; readonly outputs: OtherCountryOutputs } {
  const limited: string[] = [];
  const shock = (target: OtherMacroShock["target"]): number =>
    shocks
      .filter(
        (s) =>
          s.country === country &&
          s.target === target &&
          s.year <= inputs.year &&
          inputs.year <= (s.untilYear ?? s.year),
      )
      .reduce((sum, s) => sum + s.size, 0);

  // 1. 潜在成長率 = 生産年齢人口の伸び + アメリカの生産性の伸び + 追いつき
  const productivityGap = prev.productivityLog - inputs.leader.previousProductivityLog;
  const productivityGrowth =
    inputs.leader.productivityGrowth +
    p.catchUpSpeed * 100 * (Math.log(p.catchUpCeiling) - productivityGap) +
    shock("productivity");
  const potentialGrowth = inputs.workingAgeGrowth + productivityGrowth;

  // 2. 需給のずれ
  let outputGap =
    p.gapPersistence * prev.outputGap -
    p.oilDemandEffect * inputs.oilChange +
    p.foreignGapEffect * inputs.leader.outputGap +
    shock("demand");
  // アメリカの景気と原油から来た分を除いた、その国だけの事情の分（日本に届けるのはこちら。P20）
  const ownGap = p.gapPersistence * prev.ownGap + shock("demand");
  let realGrowth = potentialGrowth + outputGap - prev.outputGap;
  const cappedGrowth = clamp(realGrowth, limits.growth.min, limits.growth.max);
  if (cappedGrowth !== realGrowth) {
    limited.push("realGrowth");
    outputGap += cappedGrowth - realGrowth;
    realGrowth = cappedGrowth;
  }

  // 3. 物価上昇率
  const expected =
    p.expectationPersistence * prev.inflation + (1 - p.expectationPersistence) * p.inflationAnchor;
  const rawInflation =
    expected +
    p.phillipsSlope * outputGap +
    p.oilPricePassThrough * inputs.oilChange +
    shock("price");
  const inflation = clampChange(rawInflation, prev.inflation, limits.inflationChange);
  if (inflation !== rawInflation) limited.push("inflation");

  // 4. 失業率（統計が始まる前は計算しない）
  let unemployment: number | undefined;
  let structuralUnemployment: number | undefined;
  if (prev.unemployment !== undefined && prev.structuralUnemployment !== undefined) {
    structuralUnemployment =
      prev.structuralUnemployment +
      p.hysteresis * (prev.unemployment - prev.structuralUnemployment) +
      shock("unemployment");
    const raw = structuralUnemployment - p.okunCoefficient * outputGap;
    unemployment = clamp(
      clampChange(raw, prev.unemployment, limits.unemploymentChange),
      limits.unemployment.min,
      limits.unemployment.max,
    );
    if (unemployment !== raw) limited.push("unemployment");
  }

  return {
    state: {
      productivityLog: prev.productivityLog + productivityGrowth / 100,
      outputGap,
      ownGap,
      inflation,
      unemployment,
      structuralUnemployment,
    },
    outputs: {
      realGrowth,
      potentialGrowth,
      workingAgeGrowth: inputs.workingAgeGrowth,
      productivityGrowth,
      outputGap,
      ownGap,
      inflation,
      unemployment,
      limited,
    },
  };
}

// ---------------------------------------------------------------------------
// データから状態を作る
// ---------------------------------------------------------------------------

/** 使う指標の ID（3か国とも同じ名前）。 */
export function otherCountryIds(country: OtherCountry) {
  const prefix = country.toLowerCase();
  return {
    gdp: `${prefix}.real_gdp`,
    ppp: `${prefix}.real_gdp_ppp`,
    cpi: `${prefix}.cpi`,
    unemployment: `${prefix}.unemployment_rate`,
    population: `${prefix}.population`,
    workingAgeShare: `${prefix}.working_age_share`,
  } as const;
}

export function otherWorkingAge(
  table: IndicatorTable,
  country: OtherCountry,
  year: number,
): number {
  const ids = otherCountryIds(country);
  return (
    (requireValue(table, ids.population, year) * requireValue(table, ids.workingAgeShare, year)) /
    100
  );
}

/** 未来の計算を始められる年（必要な指標がすべてそろう最後の年）。そろわなければ undefined。 */
export function otherDataEndYear(table: IndicatorTable, country: OtherCountry): number | undefined {
  const { ppp, ...yearly } = otherCountryIds(country);
  if ((table.get(ppp)?.size ?? 0) === 0) return undefined;
  const lasts = Object.values(yearly).map((id) => Math.max(...(table.get(id)?.keys() ?? [])));
  const last = Math.min(...lasts);
  return Number.isFinite(last) ? last : undefined;
}

/**
 * year の年の終わりの状態をデータから作る。需給のずれは 0 から始める（モデルの仮定）。
 * 購買力平価の実質GDPのない年は、最後の値から実質GDPの伸びでつなぐ。
 * 前の年の物価がなければ inflationWhenUnknown（モデルの設定値）を使い、それもなければ例外にする。
 */
export function otherStateAt(
  table: IndicatorTable,
  country: OtherCountry,
  year: number,
  inflationWhenUnknown?: number,
): OtherCountryState {
  const ids = otherCountryIds(country);
  const pppYears = [...(table.get(ids.ppp)?.keys() ?? [])].filter((y) => y <= year);
  if (pppYears.length === 0) {
    throw new SimulationInputError(`${ids.ppp} に ${year} 年以前の値がありません`);
  }
  const base = Math.max(...pppYears);
  const growth =
    base === year
      ? 0
      : Math.log(requireValue(table, ids.gdp, year) / requireValue(table, ids.gdp, base));
  const productivityLog =
    Math.log(requireValue(table, ids.ppp, base) * 1e6) +
    growth -
    Math.log(otherWorkingAge(table, country, year));
  const cpi = optionalValue(table, ids.cpi, year);
  const previousCpi = optionalValue(table, ids.cpi, year - 1);
  const inflation =
    cpi !== undefined && previousCpi !== undefined
      ? 100 * Math.log(cpi / previousCpi)
      : inflationWhenUnknown;
  if (inflation === undefined) {
    throw new SimulationInputError(`${ids.cpi} に ${year - 1}〜${year} 年の値がありません`);
  }
  const unemployment = optionalValue(table, ids.unemployment, year);
  return {
    productivityLog,
    outputGap: 0,
    ownGap: 0,
    inflation,
    unemployment,
    structuralUnemployment: unemployment,
  };
}

// ---------------------------------------------------------------------------
// 通しの計算
// ---------------------------------------------------------------------------

export interface OtherCountryRunYear {
  readonly year: number;
  readonly outputs: OtherCountryOutputs;
  /** その年の終わりの状態 */
  readonly state: OtherCountryState;
}

export interface OtherCountryRun {
  readonly country: OtherCountry;
  readonly startYear: number;
  readonly start: OtherCountryState;
  readonly endYear: number;
  /** 設定値。年ごとに違うとき（過去と未来をまたぐ計算）は関数で渡す */
  readonly params: OtherCountryParams | ((year: number) => OtherCountryParams);
  /** 生産年齢人口（人） */
  readonly workingAge: (year: number) => number;
  /** 原油価格（ドル/バレル） */
  readonly oilPrice: (year: number) => number;
  readonly leader: (year: number) => OtherCountryInputs["leader"];
  readonly shocks?: readonly OtherMacroShock[];
  /** 失業率の統計が途中の年から始まる国で、その最初の年の値を状態に入れる（過去の計算だけで使う） */
  readonly unemploymentAt?: (year: number) => number | undefined;
}

/** startYear の翌年から endYear まで、1年ずつ通しで計算する。 */
export function runOtherCountry(run: OtherCountryRun): OtherCountryRunYear[] {
  const out: OtherCountryRunYear[] = [];
  let state = run.start;
  const { params } = run;
  const change = (at: (year: number) => number, year: number): number =>
    100 * Math.log(at(year) / at(year - 1));
  for (let year = run.startYear + 1; year <= run.endYear; year += 1) {
    const step = stepOtherCountry(
      run.country,
      state,
      {
        year,
        workingAgeGrowth: change(run.workingAge, year),
        oilChange: change(run.oilPrice, year),
        leader: run.leader(year),
      },
      typeof params === "function" ? params(year) : params,
      run.shocks ?? [],
    );
    out.push({ year, outputs: step.outputs, state: step.state });
    state = step.state;
    if (state.unemployment === undefined) {
      const first = run.unemploymentAt?.(year);
      state = { ...state, unemployment: first, structuralUnemployment: first };
    }
  }
  return out;
}
