import type { SimulationContext } from "../core/context";
import type { GameState } from "../core/state";
import { worldTrackOf } from "../scenario/track";

/**
 * 手順1：世界・国レベルの更新（P7）。値は世界の計算（scenario/track.ts）から読む。
 * - 史実モード：過去はデータの値（過去の世界・国レベルは固定。D8）、未来は公式推計とシナリオ
 * - 改変世界モード：分岐した年から先の国の経済の指標は、マクロモデルで計算した改変の値（D12）
 *
 * 地域・街区の指標（"JP-28214" など）はここでは扱わない（手順3）。値のない指標は入れない（ルール1）。
 */
export function updateWorldAndCountries(
  state: GameState,
  year: number,
  ctx: SimulationContext,
): GameState {
  const layers = worldTrackOf(ctx).layers.get(year);
  return {
    ...state,
    world: { indicators: { ...layers?.world } },
    countries: {
      JP: { indicators: { ...layers?.JP } },
      US: { indicators: { ...layers?.US } },
      CN: { indicators: { ...layers?.CN } },
      KR: { indicators: { ...layers?.KR } },
      DE: { indicators: { ...layers?.DE } },
    },
  };
}
