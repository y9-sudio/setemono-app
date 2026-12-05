import type { MacroShock } from "./model";

/**
 * 歴史上の出来事による一時的なずれ（DESIGN.md 案の2）。
 *
 * 出来事は出典つきの事実カード（data/world/events/ と data/countries/jp/events/。scripts/build_event_cards.py で作る）で、
 * size は史実に当てはめたモデルの設定値（事実ではない。ルール2）。値は DEFAULT_MACRO_PARAMS と
 * いっしょに当てはめた（2026-12-05）。
 */
export const HISTORICAL_MACRO_SHOCKS: readonly MacroShock[] = [
  // 第一次石油危機：原油の値上がり（入力）で説明しきれない、1974年の日本の物価の急騰
  { eventCardId: "jp-1973-oil-crisis", country: "JP", year: 1974, target: "price", size: 9.97 },
  // 世界金融危機：2009年の需要の落ち込み
  {
    eventCardId: "world-2008-global-financial-crisis",
    country: "US",
    year: 2009,
    target: "demand",
    size: -9.3,
  },
  {
    eventCardId: "world-2008-global-financial-crisis",
    country: "JP",
    year: 2009,
    target: "demand",
    size: -2.02,
  },
  // 新型コロナウイルス感染症：2020年の需要の落ち込み
  {
    eventCardId: "world-2020-covid-19-pandemic",
    country: "US",
    year: 2020,
    target: "demand",
    size: -3.73,
  },
  {
    eventCardId: "world-2020-covid-19-pandemic",
    country: "JP",
    year: 2020,
    target: "demand",
    size: -3.09,
  },
];
