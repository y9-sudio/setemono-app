import type { SimulationContext } from "../core/context";
import type { GameState } from "../core/state";
import { worldTrackOf } from "../scenario/track";

/**
 * 手順2：アメリカ → 日本の波及。世界の計算（scenario/track.ts）で年ごとに求めた値を、日本の指標に足す。
 * その年に値のある指標（史実・推計・モデル）は書き換えない。
 */
export function applySpillover(state: GameState, year: number, ctx: SimulationContext): GameState {
  const values = worldTrackOf(ctx).spillover.get(year);
  if (values === undefined) return state;
  const additions = Object.fromEntries(
    Object.entries(values).filter(([id]) => state.countries.JP.indicators[id] === undefined),
  );
  if (Object.keys(additions).length === 0) return state;
  return {
    ...state,
    countries: {
      ...state.countries,
      JP: { indicators: { ...state.countries.JP.indicators, ...additions } },
    },
  };
}
