import type { BusinessMove } from "@toki/schema";
import type { SimulationContext } from "../core/context";
import type { GameState } from "../core/state";
import { INFLUENCE_PARAMS } from "../region/params";
import { livingCostBase } from "./economy";
import type { Business, BusinessType, LifeStage } from "./types";

/**
 * 商売の道（D8）：商店主 → 経営者 → 開発業者。始める・広げるには、仕事の力と貯金が要る（ゲームの決まり）。
 * 商売の収入は統計のデータがまだないので、統計の平均の年収のまま（data/TODO.md）。
 */

type ForwardMove = Exclude<BusinessMove, "close">;

const TARGET: Readonly<Record<ForwardMove, BusinessType>> = {
  open_shop: "shop_owner",
  expand: "executive",
  develop: "developer",
};

/** いまの商売から次に進む動き。いちばん先まで進んでいれば null。 */
export function nextBusinessMove(business: Business | null): ForwardMove | null {
  switch (business?.type) {
    case undefined:
      return "open_shop";
    case "shop_owner":
      return "expand";
    case "executive":
      return "develop";
    case "developer":
      return null;
  }
}

export interface BusinessQuote {
  readonly move: BusinessMove;
  /** 進む先（やめるなら null） */
  readonly type: BusinessType | null;
  /** 費用（円）。生活費のデータがなくて計算できなければ null */
  readonly cost: number | null;
  readonly minWork: number;
  /** できない理由（空ならできる） */
  readonly problems: readonly string[];
}

/** 商売の動きの見積もり。state の主人公は前の年を終えた状態、stage はその年の段階。 */
export function quoteBusinessMove(
  ctx: SimulationContext,
  state: GameState,
  year: number,
  move: BusinessMove,
  stage: LifeStage,
): BusinessQuote {
  const prev = state.protagonist;
  // 失業の節目が来た年は、それまでの商売は廃業している
  const current = stage === "unemployed" ? null : prev.business;
  if (move === "close") {
    const problems = current === null ? ["商売をしていない"] : [];
    return { move, type: null, cost: 0, minWork: 0, problems };
  }
  const type = TARGET[move];
  const { minWork, costYears } = INFLUENCE_PARAMS.business[type];
  const base = livingCostBase(ctx, year, state);
  const cost = base === undefined ? null : Math.round(base.perEquivalentAdult * costYears);
  const problems: string[] = [];
  if (stage !== "working" && stage !== "unemployed") problems.push("働いている年ではない");
  if (nextBusinessMove(current) !== move) problems.push("商店主・経営者・開発業者の順に進む");
  if (prev.abilities.work < minWork) problems.push(`仕事の力が${String(minWork)}点に足りない`);
  if (cost === null) problems.push("この年の生活費のデータがなく、費用を計算できない");
  else if (prev.savings < cost) problems.push("貯金が足りない");
  return { move, type, cost, minWork, problems };
}
