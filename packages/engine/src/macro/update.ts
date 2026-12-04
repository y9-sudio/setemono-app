import type { IndicatorSeries } from "@toki/schema";
import type { SimulationContext } from "../core/context";
import type { GameState, IndicatorValue } from "../core/state";

/** 国レベルとして扱う場所（MVP は日本とアメリカ。D11）。 */
const COUNTRY_PLACES = ["JP", "US"] as const;
type CountryPlace = (typeof COUNTRY_PLACES)[number];

function isCountryPlace(place: string): place is CountryPlace {
  return (COUNTRY_PLACES as readonly string[]).includes(place);
}

/** その年の点を探す。ない年は undefined（前の年の値で埋めない。ルール1）。 */
function valueAt(series: IndicatorSeries, year: number): IndicatorValue | undefined {
  const point = series.points.find((candidate) => candidate.year === year);
  return point === undefined ? undefined : { value: point.value, kind: point.kind };
}

/**
 * 手順1：世界・国レベルの更新。
 * - 史実モード：データの値を読む（過去の世界・国レベルは固定。D8）
 * - 改変世界モードで分岐後：マクロモデルで計算する（D12。分岐点の仕組みは P7）
 *
 * いまはどちらのモードでもデータの値を読む。マクロモデルは P2 で足す。
 * 地域・街区の指標（"JP-28214" など）はここでは扱わない（手順3）。
 */
export function updateWorldAndCountries(
  state: GameState,
  year: number,
  ctx: SimulationContext,
): GameState {
  const world: Record<string, IndicatorValue> = {};
  const countries: Record<CountryPlace, Record<string, IndicatorValue>> = { JP: {}, US: {} };

  for (const series of ctx.data.indicators ?? []) {
    const target =
      series.place === "WORLD"
        ? world
        : isCountryPlace(series.place)
          ? countries[series.place]
          : undefined;
    if (target === undefined) continue;
    const value = valueAt(series, year);
    if (value !== undefined) target[series.id] = value;
  }

  return {
    ...state,
    world: { indicators: world },
    countries: { JP: { indicators: countries.JP }, US: { indicators: countries.US } },
  };
}
