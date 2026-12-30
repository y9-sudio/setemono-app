import type { OtherCountry, OtherCountryParams, OtherMacroShock } from "./others";

/**
 * 中国・韓国・ドイツのモデルの設定値（P19。DESIGN.md「中国・韓国・ドイツ」）。
 *
 * 史実に当てはめた値で、事実ではない（ルール2）。当てはめ方は日本・アメリカ（params.ts）と同じで、
 * 始まりの年のデータから2025年まで通しで計算し、実質成長率・物価上昇率・失業率の誤差が小さくなるように
 * 決めた範囲の中で探した（差分進化法、2026-12-30）。種を変えても同じ値に落ち着くことを確かめた。
 */
export interface OtherCountrySettings {
  readonly params: OtherCountryParams;
  /** 史実の通しの計算を始める年（この年はデータの値）。中国は消費者物価が1986年からなので1987年 */
  readonly startYear: number;
  /** 始まりの年の物価上昇率（%）。前の年の物価の統計がない国だけ（設定値） */
  readonly initialInflation?: number;
}

export const OTHER_COUNTRY_SETTINGS: Readonly<Record<OtherCountry, OtherCountrySettings>> = {
  CN: {
    startYear: 1987,
    params: {
      catchUpSpeed: 0.0243,
      catchUpCeiling: 1,
      expectationPersistence: 0.6626,
      inflationAnchor: 2.8729,
      gapPersistence: 0.9,
      foreignGapEffect: 0.2889,
      oilDemandEffect: 0.0128,
      phillipsSlope: 0.1,
      oilPricePassThrough: 0.0108,
      hysteresis: 0.1649,
      okunCoefficient: 0.1008,
    },
  },
  KR: {
    startYear: 1960,
    initialInflation: 15,
    params: {
      catchUpSpeed: 0.0229,
      catchUpCeiling: 1,
      expectationPersistence: 0.95,
      inflationAnchor: 5.687,
      gapPersistence: 0.6178,
      foreignGapEffect: 0.0014,
      oilDemandEffect: 0,
      phillipsSlope: 0.3988,
      oilPricePassThrough: 0.0285,
      hysteresis: 0.0575,
      okunCoefficient: 0.532,
    },
  },
  DE: {
    startYear: 1960,
    initialInflation: 2.941,
    params: {
      catchUpSpeed: 0.061,
      catchUpCeiling: 0.8738,
      expectationPersistence: 0.8503,
      inflationAnchor: 2.3415,
      gapPersistence: 0.351,
      foreignGapEffect: 0.2711,
      oilDemandEffect: 0,
      phillipsSlope: 0.2663,
      oilPricePassThrough: 0.0184,
      hysteresis: 0.0001,
      okunCoefficient: 0.02,
    },
  },
};

/** 出来事によるずれ。出来事は出典つきの事実カード、size は当てはめた設定値（shocks.ts と同じ考え方）。 */
export const OTHER_HISTORICAL_SHOCKS: readonly OtherMacroShock[] = [
  // 中国：1988年の急な物価高と、続く引き締めによる1989年の落ち込み
  {
    eventCardId: "cn-1988-inflation-and-tightening",
    country: "CN",
    year: 1988,
    target: "price",
    size: 10,
  },
  {
    eventCardId: "cn-1988-inflation-and-tightening",
    country: "CN",
    year: 1989,
    target: "demand",
    size: -6.13,
  },
  // 中国：1993〜94年の景気の過熱による物価高
  {
    eventCardId: "cn-1993-overheating",
    country: "CN",
    year: 1993,
    untilYear: 1994,
    target: "price",
    size: 9,
  },
  // 中国：WTO 加盟のあとの10年の、生産性の伸びの高まり
  {
    eventCardId: "cn-2001-wto",
    country: "CN",
    year: 2002,
    untilYear: 2011,
    target: "productivity",
    size: 3.37,
  },
  {
    eventCardId: "world-2020-covid-19-pandemic",
    country: "CN",
    year: 2020,
    target: "demand",
    size: -2.26,
  },
  // 韓国：1980年の不況（凶作・物価高・引き締め）
  { eventCardId: "kr-1980-recession", country: "KR", year: 1980, target: "demand", size: -10.68 },
  { eventCardId: "kr-1980-recession", country: "KR", year: 1980, target: "price", size: 4.24 },
  // 韓国：通貨危機による1998年の落ち込み
  { eventCardId: "kr-1997-currency-crisis", country: "KR", year: 1998, target: "demand", size: -9 },
  {
    eventCardId: "world-2020-covid-19-pandemic",
    country: "KR",
    year: 2020,
    target: "demand",
    size: -0.91,
  },
  // ドイツ：統一による1991年の需要と、東側の失業が続いた時期の構造的な失業の増え方
  { eventCardId: "de-1990-unification", country: "DE", year: 1991, target: "demand", size: 3.71 },
  {
    eventCardId: "de-1990-unification",
    country: "DE",
    year: 1991,
    untilYear: 2005,
    target: "unemployment",
    size: 0.4,
  },
  // ドイツ：2003〜06年に段階的に行われた労働市場改革のあとの、構造的な失業の減り方
  {
    eventCardId: "de-2003-labour-market-reform",
    country: "DE",
    year: 2006,
    untilYear: 2015,
    target: "unemployment",
    size: -0.73,
  },
  {
    eventCardId: "world-2008-global-financial-crisis",
    country: "DE",
    year: 2009,
    target: "demand",
    size: -4.03,
  },
  {
    eventCardId: "world-2020-covid-19-pandemic",
    country: "DE",
    year: 2020,
    target: "demand",
    size: -4.12,
  },
  // ドイツ：2022年のエネルギーの値上がり（原油の値だけでは表せない、欧州の天然ガスの急騰）
  {
    eventCardId: "world-2022-energy-price-surge",
    country: "DE",
    year: 2022,
    target: "price",
    size: 2.94,
  },
];
