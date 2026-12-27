import type { DataKind, MortalityTable } from "@toki/schema";
import type { SimulationContext } from "../core/context";
import type { GameState } from "../core/state";
import { LIFE_PARAMS } from "./params";

/**
 * 主人公の寿命。65歳から、その年・その年齢の実際の死亡率（将来は社人研の将来生命表）で、毎年判定する。
 * 健康の点数が同じ年齢の目安より高いと死亡率は下がり、低いと上がる（ゲームの決まり）。
 */

/** その年・その年齢の死亡率。データのない年・年齢は undefined（表の最後の年齢より上は、最後の年齢の値）。 */
export function mortalityRate(
  table: MortalityTable | undefined,
  year: number,
  age: number,
): { readonly value: number; readonly kind: DataKind } | undefined {
  if (table === undefined || age < table.ageFrom) return undefined;
  const row = table.years[year - (table.years[0]?.year ?? 0)];
  const value = row?.rates[Math.min(age, table.ageTo) - table.ageFrom];
  return row === undefined || value === undefined ? undefined : { value, kind: row.kind };
}

export function mortalityTableOf(ctx: SimulationContext): MortalityTable | undefined {
  return ctx.data.mortality?.find((table) => table.place === "JP");
}

/** 同じ年齢の健康の目安（既定の配分で暮らしたときのおよその点数）。 */
export function typicalHealth(age: number): number {
  const { typicalHealthAt65, typicalHealthPerYear, typicalHealthMin } = LIFE_PARAMS.mortality;
  return Math.max(typicalHealthMin, typicalHealthAt65 - typicalHealthPerYear * (age - 65));
}

/** 健康の点数による死亡率の倍率：目安より healthHalving 点高いと半分、低いと2倍（上限と下限あり）。 */
export function healthMortalityFactor(age: number, health: number): number {
  const { healthHalving, minFactor, maxFactor } = LIFE_PARAMS.mortality;
  const factor = 2 ** ((typicalHealth(age) - health) / healthHalving);
  return Math.min(maxFactor, Math.max(minFactor, factor));
}

/** その年に主人公が亡くなる確率。state は前の年を終えた状態（健康は前の年の終わりの点数）。 */
export function deathProbability(state: GameState, year: number, ctx: SimulationContext): number {
  const { birthYear, abilities } = state.protagonist;
  const age = year - birthYear;
  if (age < LIFE_PARAMS.mortality.fromAge) return 0;
  const rate = mortalityRate(mortalityTableOf(ctx), year, age);
  if (rate === undefined) return 0;
  return Math.min(1, rate.value * healthMortalityFactor(age, abilities.health));
}

export interface SurvivalComparison {
  /** 同じ年に生まれて65歳まで生きた人のうち、その年齢の誕生日を過ぎて生きる割合（%） */
  readonly surviving: number;
  /** 同じ年に生まれて65歳まで生きた人の、半分が亡くなる年齢（表の最後の年までに半分にならなければ null） */
  readonly medianAge: number | null;
  /** 計算に使った死亡率の種類（推計や延長を含むか） */
  readonly kind: DataKind;
}

/** 寿命の、実際の多数派との比較（D7 ③）。生まれた年ごとに、各年の死亡率をたどって計算する。 */
export function survivalComparison(
  table: MortalityTable | undefined,
  birthYear: number,
  age: number,
): SurvivalComparison | undefined {
  const from = LIFE_PARAMS.mortality.fromAge;
  if (table === undefined || age < from) return undefined;
  const order: readonly DataKind[] = ["fact", "projection", "extrapolation"];
  let alive = 1;
  let surviving: number | undefined;
  let medianAge: number | null = null;
  let kind: DataKind = "fact";
  for (let a = from; ; a += 1) {
    const rate = mortalityRate(table, birthYear + a, a);
    if (rate === undefined) break;
    alive *= 1 - rate.value;
    if (a <= age && order.indexOf(rate.kind) > order.indexOf(kind)) kind = rate.kind;
    if (a === age) surviving = alive * 100;
    if (medianAge === null && alive <= 0.5) medianAge = a;
    if (a > table.ageTo + 20) break;
  }
  return surviving === undefined ? undefined : { surviving, medianAge, kind };
}
