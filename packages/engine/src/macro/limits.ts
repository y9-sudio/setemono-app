/**
 * 変化の速さの上限（CLAUDE.md ルール5、DESIGN.md 案の6）。
 *
 * 根拠は 1961〜2025年の日米の実績（data/ の指標から計算）でいちばん大きかった変化で、
 * それに余裕を足した値を上限にする。モデルの計算がこれを超えたら、上限で止める。
 * 史実再現テストでは、上限に当たった年がないことも確かめる（当たるならモデルか上限を見直す）。
 */
export interface RateLimits {
  /** 実質成長率（%）の下限と上限 */
  readonly growth: { readonly min: number; readonly max: number };
  /** 物価上昇率（%）の、前年からの変化の大きさの上限（%ポイント） */
  readonly inflationChange: number;
  /** 失業率（%）の、前年からの変化の大きさの上限（%ポイント） */
  readonly unemploymentChange: number;
  /** 失業率（%）の下限と上限 */
  readonly unemployment: { readonly min: number; readonly max: number };
  /** 長期金利（%）の、前年からの変化の大きさの上限（%ポイント） */
  readonly longRateChange: number;
}

export const RATE_LIMITS: RateLimits = {
  // 実績の最大は日本の 1968年 +12.1%、最小は日本の 2009年 −6.1%（WDI の実質GDP、対数の変化率）。
  // 上は +15%、下は −10% にする（2020年のような急な落ち込みが重なっても止めすぎない幅）。
  growth: { min: -10, max: 15 },
  // 実績の最大は日本の 1974年 +9.9 ポイント、1975年 −9.8 ポイント。余裕を足して 12 ポイント。
  inflationChange: 12,
  // 実績の最大はアメリカの 2020年 +4.4 ポイント（年平均）。余裕を足して 6 ポイント。
  unemploymentChange: 6,
  // 実績の範囲は 1.1%（日本 1964・1969〜70年）〜 9.7%（アメリカ 1982年）。
  // 下は 0.5%（職探しの途中の人がいるため 0 にはならない）、上は 25%（実績の最大の2倍余り。
  // 計算が壊れたときに止めるための値で、史実の値ではない）。
  unemployment: { min: 0.5, max: 25 },
  // 実績の最大はアメリカの 1986年 −2.95 ポイント。余裕を足して 4 ポイント。
  longRateChange: 4,
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** 前年の値から ±limit の範囲に収める。 */
export function clampChange(value: number, previous: number, limit: number): number {
  return clamp(value, previous - limit, previous + limit);
}
