import type { MacroYearInputs } from "./inputs";
import { clamp, clampChange, RATE_LIMITS, type RateLimits } from "./limits";
import type { CountryParams, MacroParams } from "./params";

/**
 * 日本・アメリカの国レベルのマクロモデル（1年ごと）。式は DESIGN.md「案」の1〜6。
 * 純粋な関数だけで書く（乱数・時刻・外部の状態を使わない。ルール3・6）。
 *
 * 記号：t は年、g は対数の変化率（%）、y は需給のずれ（GDP ギャップ、%）。
 */

export type Country = "JP" | "US";
export const COUNTRIES: readonly Country[] = ["US", "JP"];

/** 1か国の、年をまたいで持ち越す状態。 */
export interface CountryState {
  /** 生産年齢人口1人あたりの生産性の対数（購買力平価の実質GDP ÷ 生産年齢人口、2021年ドル） */
  readonly productivityLog: number;
  /** 需給のずれ（%）。プラスは需要が強い */
  readonly outputGap: number;
  /** 物価上昇率（%） */
  readonly inflation: number;
  /** 失業率（%） */
  readonly unemployment: number;
  /** 構造的な失業率（%）。実際の失業率に少しずつ引き寄せられる（履歴効果） */
  readonly structuralUnemployment: number;
  /** 実質の政策金利と中立の実質金利の差（%ポイント）。需給のずれには翌年に効く */
  readonly realRateGap: number;
}

export interface MacroState {
  /** 最後に計算し終えた年 */
  readonly year: number;
  /** その年の外生の入力（翌年の変化率の計算に使う） */
  readonly inputs: MacroYearInputs;
  readonly JP: CountryState;
  readonly US: CountryState;
}

/**
 * 歴史上の出来事による一時的なずれ（DESIGN.md 案の2）。
 * 出来事そのものは出典つきの事実カード（eventCardId）で、size はモデルの設定値（事実ではない。ルール2）。
 */
export interface MacroShock {
  readonly eventCardId: string;
  readonly country: Country;
  readonly year: number;
  /** demand：需給のずれに足す（%）／price：物価上昇率に足す（%ポイント） */
  readonly target: "demand" | "price";
  readonly size: number;
}

/** 1か国の、その年の計算結果。 */
export interface CountryOutputs {
  /** 実質成長率（%、対数の変化率） */
  readonly realGrowth: number;
  /** 潜在成長率（%） */
  readonly potentialGrowth: number;
  /** 生産年齢人口の伸び（%） */
  readonly workingAgeGrowth: number;
  /** 生産性の伸び（%） */
  readonly productivityGrowth: number;
  readonly outputGap: number;
  /** 物価上昇率（%、対数の変化率） */
  readonly inflation: number;
  /** 期待物価上昇率（%） */
  readonly expectedInflation: number;
  /** 中立の実質金利（%） */
  readonly neutralRealRate: number;
  /** 失業率（%） */
  readonly unemployment: number;
  /** 長期金利（10年国債利回り、%） */
  readonly longRate: number;
  /** 変化の速さの上限で止めた項目（ルール5）。ふつうは空 */
  readonly limited: readonly string[];
}

export interface MacroYearResult {
  readonly state: MacroState;
  readonly outputs: Readonly<Record<Country, CountryOutputs>>;
}

const logChange = (current: number, previous: number): number => 100 * Math.log(current / previous);

function shockSum(
  shocks: readonly MacroShock[],
  country: Country,
  year: number,
  target: MacroShock["target"],
): number {
  return shocks
    .filter((s) => s.country === country && s.year === year && s.target === target)
    .reduce((sum, s) => sum + s.size, 0);
}

interface CountryStepArgs {
  readonly country: Country;
  readonly prev: CountryState;
  readonly params: CountryParams;
  readonly inputs: MacroYearInputs;
  readonly prevInputs: MacroYearInputs;
  readonly productivityGrowth: number;
  readonly foreignOutputGap: number;
  /** 輸出を通して需給のずれに足す幅（%。日本だけ。P20） */
  readonly overseasDemand: number;
  readonly shocks: readonly MacroShock[];
  readonly limits: RateLimits;
}

function stepCountry(args: CountryStepArgs): { state: CountryState; outputs: CountryOutputs } {
  const { country, prev, params: p, inputs, prevInputs, shocks, limits } = args;
  const year = inputs.year;
  const limited: string[] = [];

  // 1. 潜在成長率 = 生産年齢人口の伸び + 生産性の伸び
  const workingAgeGrowth = logChange(
    inputs[country].workingAgePopulation,
    prevInputs[country].workingAgePopulation,
  );
  const potentialGrowth = workingAgeGrowth + args.productivityGrowth;

  // 外からの価格の変化：原油（ドル建て）と円ドル相場（日本だけ）
  const oilChange = logChange(inputs.oilPriceUsd, prevInputs.oilPriceUsd);
  const fxChange = country === "JP" ? logChange(inputs.usdJpy, prevInputs.usdJpy) : 0;
  const localOilChange = oilChange + fxChange;

  // 期待物価上昇率：前年の物価上昇率と、長い目で見た水準（anchor）の重みつき平均
  const expectedInflation =
    p.expectationPersistence * prev.inflation + (1 - p.expectationPersistence) * p.inflationAnchor;

  // 2. 需給のずれ：前の年の実質の政策金利が中立の金利より高いほど、原油が上がるほど弱くなる
  //    （金融政策は1年遅れて効く。実質金利 = 政策金利 − 期待物価上昇率）
  const neutralRealRate = p.neutralRateBase + p.neutralRateGrowthLink * potentialGrowth;
  const realRateGap = inputs[country].policyRate - expectedInflation - neutralRealRate;
  let outputGap =
    p.gapPersistence * prev.outputGap -
    p.rateSensitivity * prev.realRateGap -
    p.oilDemandEffect * localOilChange +
    p.foreignGapEffect * args.foreignOutputGap +
    args.overseasDemand +
    shockSum(shocks, country, year, "demand");

  let realGrowth = potentialGrowth + outputGap - prev.outputGap;
  const cappedGrowth = clamp(realGrowth, limits.growth.min, limits.growth.max);
  if (cappedGrowth !== realGrowth) {
    limited.push("realGrowth");
    outputGap += cappedGrowth - realGrowth;
    realGrowth = cappedGrowth;
  }

  // 3. 物価上昇率 = 期待 + κ × 需給のずれ + 原油・円安の影響
  const rawInflation =
    expectedInflation +
    p.phillipsSlope * outputGap +
    p.oilPricePassThrough * oilChange +
    p.fxPassThrough * fxChange +
    shockSum(shocks, country, year, "price");
  const inflation = clampChange(rawInflation, prev.inflation, limits.inflationChange);
  if (inflation !== rawInflation) limited.push("inflation");

  // 4. 失業率 = 構造的な失業率 − オークン係数 × 需給のずれ
  const structuralUnemployment =
    prev.structuralUnemployment + p.hysteresis * (prev.unemployment - prev.structuralUnemployment);
  const rawUnemployment = structuralUnemployment - p.okunCoefficient * outputGap;
  const unemployment = clamp(
    clampChange(rawUnemployment, prev.unemployment, limits.unemploymentChange),
    limits.unemployment.min,
    limits.unemployment.max,
  );
  if (unemployment !== rawUnemployment) limited.push("unemployment");

  // 5. 長期金利 = 政策金利と「中立の金利 + 期待物価上昇率」の重みつき平均 + 期間のプレミアム
  const longRate =
    p.termPremium +
    p.longRatePolicyWeight * inputs[country].policyRate +
    (1 - p.longRatePolicyWeight) * (neutralRealRate + expectedInflation);

  return {
    state: {
      productivityLog: prev.productivityLog + args.productivityGrowth / 100,
      outputGap,
      inflation,
      unemployment,
      structuralUnemployment,
      realRateGap,
    },
    outputs: {
      realGrowth,
      potentialGrowth,
      workingAgeGrowth,
      productivityGrowth: args.productivityGrowth,
      outputGap,
      inflation,
      expectedInflation,
      neutralRealRate,
      unemployment,
      longRate,
      limited,
    },
  };
}

/**
 * 1年進める。アメリカを先に計算し、その需給のずれを日本に渡す（D11：アメリカ → 日本）。
 * inputs.year は state.year + 1 でなければならない。
 * overseasDemand は、中国・韓国・ドイツの景気が輸出を通して日本の需給のずれに足す幅（%。overseas-demand.ts）。
 */
export function stepMacro(
  state: MacroState,
  inputs: MacroYearInputs,
  params: MacroParams,
  shocks: readonly MacroShock[] = [],
  limits: RateLimits = RATE_LIMITS,
  overseasDemand = 0,
): MacroYearResult {
  if (inputs.year !== state.year + 1) {
    throw new RangeError(`マクロモデルは1年ずつ進める（${state.year}年の次に ${inputs.year}年）`);
  }
  // 生産性の伸び：アメリカは基調の伸び。日本はアメリカとの差に応じた「追いつき」を足す
  const productivityGap = state.JP.productivityLog - state.US.productivityLog;
  const usProductivityGrowth = params.US.trendProductivityGrowth;
  const jpProductivityGrowth =
    params.US.trendProductivityGrowth +
    params.JP.catchUpSpeed * 100 * (Math.log(params.JP.catchUpCeiling) - productivityGap) +
    (params.JP.extraProductivityGrowth ?? 0);

  const common = { prevInputs: state.inputs, inputs, shocks, limits };
  const us = stepCountry({
    ...common,
    country: "US",
    prev: state.US,
    params: params.US,
    productivityGrowth: usProductivityGrowth,
    foreignOutputGap: 0,
    overseasDemand: 0,
  });
  const jp = stepCountry({
    ...common,
    country: "JP",
    prev: state.JP,
    params: params.JP,
    productivityGrowth: jpProductivityGrowth,
    foreignOutputGap: us.outputs.outputGap,
    overseasDemand,
  });
  return {
    state: { year: inputs.year, inputs, JP: jp.state, US: us.state },
    outputs: { JP: jp.outputs, US: us.outputs },
  };
}
