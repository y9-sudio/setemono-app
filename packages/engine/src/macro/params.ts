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
}

export interface MacroParams {
  readonly US: UsParams;
  readonly JP: JpParams;
}
