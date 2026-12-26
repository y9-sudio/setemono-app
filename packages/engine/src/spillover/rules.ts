import type { SpilloverRule, SpilloverSetting } from "@toki/schema";
import type { IndicatorValue } from "../core/state";

/**
 * 波及ルール（アメリカ → 日本。D11）の計算（P7、2026-12-26 承認：変化を運ぶ）。
 *
 * 日本の値の変化 ＝ 強さ ×（アメリカの「遅れ年数前」の同じ1年の変化）
 *   JP(t) ＝ JP(t − 1) ＋ strength ×（US(t − lag) − US(t − 1 − lag)）
 *
 * - 効かせるのは、日本の指標の最後の実績より後の年だけ（過去は史実のまま。D8）。公式の推計やマクロモデルの
 *   値がある指標には効かせない（推計・モデルの方を優先する）。
 * - 遅れが1年より短い（0年や日本が先行）のルールは、アメリカから日本へは届かないので使わない。
 * - アメリカの値（実績・推計・モデル）がない年で止める（推測で埋めない。ルール1）。
 * - 1年の変化の大きさは、日本のその指標の実績でいちばん大きかった1年の変化までにする（ルール5）。
 *   単位が % の指標は 0〜100 に収める。
 * - 種類は scenario（波及の仮定で計算した値。ルール2）。
 */

/** 波及ルールの日本の指標に対応するアメリカの指標（名前の違うものだけ書く）。 */
const US_COUNTERPART: Readonly<Record<string, string>> = {
  "jp.university_enrollment_rate": "us.college_enrollment_rate",
};

export function usCounterpart(japanIndicator: string): string {
  return US_COUNTERPART[japanIndicator] ?? `us.${japanIndicator.slice("jp.".length)}`;
}

/** 実際に使う遅れ・強さ（データの値か、架空波及シミュレーションの設定）。 */
export interface EffectiveSpillover {
  readonly rule: SpilloverRule;
  readonly enabled: boolean;
  readonly lagYears: number;
  readonly strength: number;
  /** 設定で変えたか */
  readonly custom: boolean;
}

/** 既定は、検証済みのルールだけをデータの遅れ（推定値を丸めた年）と強さで使う。 */
export function effectiveSpillover(
  rules: readonly SpilloverRule[],
  settings: readonly SpilloverSetting[] | undefined,
): EffectiveSpillover[] {
  const byId = new Map((settings ?? []).map((setting) => [setting.id, setting]));
  return rules.map((rule) => {
    const setting = byId.get(rule.id);
    return setting === undefined
      ? {
          rule,
          enabled: rule.verified,
          lagYears: Math.round(rule.lagYears.estimate),
          strength: rule.strength,
          custom: false,
        }
      : {
          rule,
          enabled: setting.enabled,
          lagYears: setting.lagYears,
          strength: setting.strength,
          custom: true,
        };
  });
}

export interface SpilloverInputs {
  /** 日本の指標の、最後の実績の年と値（ない指標は undefined） */
  readonly japanLastFact: (id: string) => { year: number; value: number } | undefined;
  /** 日本の指標の実績で、いちばん大きかった1年の変化の大きさ */
  readonly japanMaxAnnualChange: (id: string) => number | undefined;
  readonly japanUnit: (id: string) => string | undefined;
  /** その年に、日本の指標にほかの計算（推計・モデル）の値があるか */
  readonly japanHasOtherValue: (id: string, year: number) => boolean;
  /** アメリカの指標の値（実績・推計・モデル） */
  readonly usValue: (id: string, year: number) => number | undefined;
  readonly endYear: number;
}

/** 年 → 日本の指標の値（波及で計算したもの）。 */
export function spilloverValues(
  settings: readonly EffectiveSpillover[],
  inputs: SpilloverInputs,
): Map<number, Record<string, IndicatorValue>> {
  const out = new Map<number, Record<string, IndicatorValue>>();
  for (const { rule, enabled, lagYears, strength } of settings) {
    if (!enabled || lagYears < 1) continue;
    for (const { indicator } of rule.affects) {
      const last = inputs.japanLastFact(indicator);
      if (last === undefined) continue;
      const usId = usCounterpart(indicator);
      const maxChange = inputs.japanMaxAnnualChange(indicator) ?? Number.POSITIVE_INFINITY;
      const isShare = inputs.japanUnit(indicator)?.startsWith("%") === true;
      let value = last.value;
      for (let year = last.year + 1; year <= inputs.endYear; year += 1) {
        if (inputs.japanHasOtherValue(indicator, year)) break;
        const now = inputs.usValue(usId, year - lagYears);
        const before = inputs.usValue(usId, year - lagYears - 1);
        if (now === undefined || before === undefined) break;
        const change = Math.max(-maxChange, Math.min(maxChange, strength * (now - before)));
        value = isShare ? Math.max(0, Math.min(100, value + change)) : value + change;
        const values = out.get(year) ?? {};
        values[indicator] = { value, kind: "scenario" };
        out.set(year, values);
      }
    }
  }
  return out;
}
