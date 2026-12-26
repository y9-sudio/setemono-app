/**
 * マクロモデルの設定値（パラメータ）。式は model.ts、考え方は DESIGN.md。
 *
 * 値は「史実を再現できるように当てはめた設定値」で、事実ではない（ルール2）。
 * 当てはめ方と、それぞれの値の意味・範囲の根拠は DESIGN.md「パラメータ」に書く。
 */
export interface CountryParams {
  /** 期待物価上昇率のうち、前年の物価上昇率の重み（0〜1）。残りは inflationAnchor */
  readonly expectationPersistence: number;
  /** 長い目で見た物価上昇率の水準（%） */
  readonly inflationAnchor: number;
  /** 需給のずれの持続性（前年のずれが残る割合、0〜1） */
  readonly gapPersistence: number;
  /** 実質の政策金利が中立より 1 ポイント高いときに、需給のずれが小さくなる幅（%） */
  readonly rateSensitivity: number;
  /** 中立の実質金利の定数部分（%） */
  readonly neutralRateBase: number;
  /** 中立の実質金利が、潜在成長率 1 ポイントあたりに動く幅 */
  readonly neutralRateGrowthLink: number;
  /** 原油（自国通貨建て）が 1% 上がったときに、需給のずれが小さくなる幅（%） */
  readonly oilDemandEffect: number;
  /** 相手国（アメリカ）の需給のずれが 1% のときに、自国の需給のずれに足す幅（日本だけ。アメリカは 0） */
  readonly foreignGapEffect: number;
  /** フィリップス曲線の傾き：需給のずれ 1% あたりの物価上昇率の上乗せ（%ポイント） */
  readonly phillipsSlope: number;
  /** 原油（ドル建て）が 1% 上がったときの物価上昇率の上乗せ（%ポイント） */
  readonly oilPricePassThrough: number;
  /** 円安（円/ドルが 1% 上がる）のときの物価上昇率の上乗せ（日本だけ。アメリカは 0） */
  readonly fxPassThrough: number;
  /** 構造的な失業率が、実際の失業率に1年で近づく割合（履歴効果、0〜1） */
  readonly hysteresis: number;
  /** オークン係数：需給のずれ 1% あたりの失業率の低下（%ポイント） */
  readonly okunCoefficient: number;
  /** 長期金利の期間のプレミアム（%） */
  readonly termPremium: number;
  /** 長期金利のうち、いまの政策金利の重み（0〜1） */
  readonly longRatePolicyWeight: number;
}

export interface UsParams extends CountryParams {
  /** アメリカの生産年齢人口1人あたりの生産性の、基調の伸び（%/年） */
  readonly trendProductivityGrowth: number;
}

export interface JpParams extends CountryParams {
  /** 追いつきの速さ：生産性の差（対数）1 あたり、1年で縮まる割合 */
  readonly catchUpSpeed: number;
  /** 追いつきの上限：日本の生産性がアメリカの何倍まで近づくか（0〜1） */
  readonly catchUpCeiling: number;
  /** 未来シナリオで日本の生産性の伸びに足す幅（%ポイント/年。P7）。史実の当てはめでは使わない（省略＝0） */
  readonly extraProductivityGrowth?: number;
}

export interface MacroParams {
  readonly US: UsParams;
  readonly JP: JpParams;
}

/**
 * 史実（1961〜2025年）に当てはめた設定値（2026-12-05）。
 *
 * 当てはめ方：1960年のデータから2025年まで通しで計算し、日米の実質成長率・物価上昇率・失業率・
 * 長期金利の誤差が小さくなるように、DESIGN.md「パラメータの範囲」の中で探した（差分進化法）。
 * 範囲は、改変世界モードで政策や原油を変えたときの効き方がありえないものにならないように決めた。
 */
export const DEFAULT_MACRO_PARAMS: MacroParams = {
  US: {
    trendProductivityGrowth: 1.2516,
    expectationPersistence: 0.9498,
    inflationAnchor: 1.7835,
    gapPersistence: 0.8967,
    rateSensitivity: 0.2125,
    neutralRateBase: 1.6245,
    neutralRateGrowthLink: 0.4882,
    oilDemandEffect: 0.0178,
    foreignGapEffect: 0,
    phillipsSlope: 0.1069,
    oilPricePassThrough: 0.0256,
    fxPassThrough: 0,
    hysteresis: 0.0105,
    okunCoefficient: 0.5733,
    termPremium: 0.3349,
    longRatePolicyWeight: 0.6511,
  },
  JP: {
    catchUpSpeed: 0.0673,
    catchUpCeiling: 0.7648,
    expectationPersistence: 0.7837,
    inflationAnchor: 3.1369,
    gapPersistence: 0.7941,
    rateSensitivity: 0.1065,
    neutralRateBase: -1.9061,
    neutralRateGrowthLink: 0.5119,
    oilDemandEffect: 0.0156,
    foreignGapEffect: 0.3091,
    phillipsSlope: 0.212,
    oilPricePassThrough: 0.0143,
    fxPassThrough: 0.03,
    hysteresis: 0.0371,
    okunCoefficient: 0.3082,
    termPremium: 1.2502,
    longRatePolicyWeight: 0.9497,
  },
};
