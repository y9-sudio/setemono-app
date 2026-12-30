import type { BranchChange } from "@toki/schema";
import { SimulationInputError } from "../core/context";
import type { IndicatorTable } from "./inputs";
import type { MacroParams } from "./params";
import {
  OTHER_COUNTRIES,
  type OtherCountry,
  type OtherCountryOutputs,
  type OtherMacroShock,
} from "./others";

/**
 * 中国・韓国・ドイツの景気が、日本からの輸出を通して日本の需要に届く計算（P20。DESIGN.md「海外の景気が日本に届く道」）。
 *
 *   日本の需給のずれに足す幅（%）＝ 強さ × その国への輸出額の割合（名目GDP比）× その国の需要のずれ（%）
 *
 * 需要のずれは「その国だけの事情」の分（ownGap）で、アメリカの景気と原油の値から来た分は入れない。
 * アメリカの景気と原油は model.ts の foreignGapEffect・oilDemandEffect で日本に直接届いていて、史実に当てはめた
 * その係数（アメリカへの輸出の割合の約10倍）は世界全体の景気の連動を含むので、足すと二重に数えることになる。
 * 純粋な関数だけで書く（ルール3・6）。
 */

/** 日本からその国への輸出額の、名目GDPに対する割合（%）の指標。 */
export function exportShareId(country: OtherCountry): string {
  return `jp.export_share_${country.toLowerCase()}`;
}

/** その国の景気が日本の需給のずれに足す幅（%）を画面に出すための名前。データにはない、計算した値。 */
export function overseasDemandId(country: OtherCountry): string {
  return `jp.overseas_demand_${country.toLowerCase()}`;
}

/** 届く強さの倍率（1 が輸出の割合どおり）。省略した国は 1。 */
export type OverseasStrength = Readonly<Partial<Record<OtherCountry, number | undefined>>>;

/**
 * その年の輸出の割合（%）。実績の最後の年より後は、最後の実績のまま（シナリオの仮定）。
 * 統計が始まる前の年は undefined（推測で埋めない。ルール1。その年は日本に届けない）。
 */
export function exportShareAt(
  table: IndicatorTable,
  country: OtherCountry,
  year: number,
): number | undefined {
  const values = table.get(exportShareId(country));
  if (values === undefined || values.size === 0) return undefined;
  return values.get(year) ?? (year > Math.max(...values.keys()) ? lastValue(values) : undefined);
}

function lastValue(values: ReadonlyMap<number, number>): number | undefined {
  return values.get(Math.max(...values.keys()));
}

/**
 * その国の事情による需要のずれ（%）。ふつうは出来事によるずれとその名残り。
 * 改変世界で伸びの基調が変わったときは、その年に失われた（増えた）伸びも足す。基調の変化は、足した年のあと
 * 日本の側の戻り（gapPersistence）で薄れていく（日本の経済が、ほかの需要に合わせて直っていくとみなす）。
 */
export function foreignDemand(outputs: OtherCountryOutputs, base?: OtherCountryOutputs): number {
  return outputs.ownGap + (base === undefined ? 0 : outputs.potentialGrowth - base.potentialGrowth);
}

/** 1か国から日本に届く幅（%）。 */
export function demandEffect(share: number, demand: number, strength = 1): number {
  return (strength * share * demand) / 100;
}

export type OverseasDemand = ReadonlyMap<number, Readonly<Partial<Record<OtherCountry, number>>>>;

type CountryRuns = Readonly<
  Partial<
    Record<
      OtherCountry,
      readonly { readonly year: number; readonly outputs: OtherCountryOutputs }[]
    >
  >
>;

/** 年 → 国 → 日本に届く幅（%）。baseRuns は、改変世界の計算のときの「改変しない計算」。 */
export function overseasDemand(
  table: IndicatorTable,
  runs: CountryRuns,
  strength: OverseasStrength = {},
  baseRuns?: CountryRuns,
): OverseasDemand {
  const out = new Map<number, Partial<Record<OtherCountry, number>>>();
  for (const country of OTHER_COUNTRIES) {
    const base = new Map((baseRuns?.[country] ?? []).map((y) => [y.year, y.outputs]));
    for (const { year, outputs } of runs[country] ?? []) {
      const share = exportShareAt(table, country, year);
      if (share === undefined) continue;
      const effects = out.get(year) ?? {};
      effects[country] = demandEffect(
        share,
        foreignDemand(outputs, base.get(year)),
        strength[country],
      );
      out.set(year, effects);
    }
  }
  return out;
}

/** その年に3か国から日本に届く幅の合計（%）。計算していない年は 0。 */
export function totalOverseasDemand(demand: OverseasDemand, year: number): number {
  const effects = demand.get(year);
  return OTHER_COUNTRIES.reduce((sum, country) => sum + (effects?.[country] ?? 0), 0);
}

/**
 * 過去の出来事によるずれを、別の年にもう一度起こす（改変世界の「もしも」）。
 * 大きさは、史実に当てはめたずれ × 強さ（ゲームが新しい数字を作らない）。
 */
export function repeatedShocks(
  shocks: readonly OtherMacroShock[],
  changes: readonly { readonly change: BranchChange; readonly strength: number }[],
): OtherMacroShock[] {
  return changes.flatMap(({ change, strength }) => {
    if (change.kind !== "repeat_shock") return [];
    const source = shocks.find(
      (s) =>
        s.eventCardId === change.eventCardId &&
        s.country === change.country &&
        s.target === change.target,
    );
    if (source === undefined) {
      throw new SimulationInputError(
        `${change.eventCardId}（${change.country}・${change.target}）の出来事のずれがありません`,
      );
    }
    const { untilYear: _until, ...once } = source;
    return [{ ...once, year: change.year, size: source.size * strength }];
  });
}

/** 海外の「もしも」が、日本の需要（需給のずれ、%）と失業率（ポイント）を変えた分（P21）。 */
export interface OverseasImpact {
  readonly demand: number;
  readonly unemployment: number;
}

/**
 * 改変した計算と改変しない計算の差のうち、海外の需要から来た分だけを取り出す（P21）。
 * アメリカの需給のずれの差（model.ts の foreignGapEffect）と、3か国から輸出で届く幅の差を、日本のモデルと同じ
 * 残り方（gapPersistence）・失業率への伝わり方（okunCoefficient・hysteresis）で積み上げる。
 * 日本の金利の変更など、国内の「もしも」の分は入らない。
 */
export function overseasImpact(
  years: readonly {
    readonly year: number;
    /** アメリカの需給のずれの差（%） */
    readonly usGap: number;
    /** 3か国から届く幅の差（%） */
    readonly exports: number;
  }[],
  params: (year: number) => MacroParams,
): ReadonlyMap<number, OverseasImpact> {
  const out = new Map<number, OverseasImpact>();
  let demand = 0;
  let unemployment = 0;
  let structural = 0;
  for (const { year, usGap, exports } of years) {
    const p = params(year).JP;
    demand = p.gapPersistence * demand + p.foreignGapEffect * usGap + exports;
    structural += p.hysteresis * (unemployment - structural);
    unemployment = structural - p.okunCoefficient * demand;
    if (demand !== 0 || unemployment !== 0) out.set(year, { demand, unemployment });
  }
  return out;
}
