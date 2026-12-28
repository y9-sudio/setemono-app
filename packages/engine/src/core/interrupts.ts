import { yearOf, type EventCard, type TurnChoice } from "@toki/schema";
import { cachedByRegion, concernsRegion } from "../region/place";
import { SimulationInputError, type SimulationContext } from "./context";
import { Rng } from "./rng";
import type { GameState } from "./state";

/** その年に起きた割り込みイベント。 */
export interface FiredEvent {
  readonly id: string;
  /** history：歴史的出来事（事実カード） / life：人生の節目 */
  readonly origin: "history" | "life";
  /** 選択の履歴にある回答（選んだ選択肢のID）。選択肢がない、または回答の記録がないときは null */
  readonly response: string | null;
  /** 実際に使った選択肢。回答がなければ既定の選び方（人生の節目）。選択肢がなければ null */
  readonly appliedOption: string | null;
}

interface DetectedEvent {
  readonly id: string;
  readonly origin: FiredEvent["origin"];
  readonly optionIds: readonly string[];
  readonly defaultOption: string | null;
}

/** ロケールに左右されない並べ替え（UTF-16 コード単位の順）。 */
function compareIds(a: { readonly id: string }, b: { readonly id: string }): number {
  if (a.id < b.id) return -1;
  return a.id > b.id ? 1 : 0;
}

/** 舞台にかかわるカード（舞台の外の市のカードは、その年の出来事に出さない。P12）。 */
const cardsOfRegion = cachedByRegion<EventCard>(concernsRegion);

/** ゲームで使ってよいカードか。todo（未確認）は使わない。史実モードでは改変世界のカードを使わない。 */
function isPlayableCard(card: EventCard, ctx: SimulationContext): boolean {
  if (card.status !== "ok") return false;
  if (ctx.initial.mode === "historical" && card.kind === "counterfactual") return false;
  return true;
}

/**
 * 手順4：割り込みイベントの判定（歴史的出来事と人生の節目）。
 * - 歴史的出来事：その年の日付をもつ事実カード（乱数を使わない）
 * - 人生の節目：規則ごとに別の乱数系列で発生を判定する
 * 結果はIDの順に並べ、データの読み込み順に左右されないようにする。
 */
function detectInterrupts(state: GameState, year: number, ctx: SimulationContext): DetectedEvent[] {
  const history = cardsOfRegion(ctx.data.eventCards, ctx.initial.homePlace)
    .filter((card) => isPlayableCard(card, ctx) && yearOf(card.date) === year)
    .toSorted(compareIds)
    .map((card) => ({
      id: card.id,
      origin: "history" as const,
      optionIds: card.choices?.options.map((option) => option.id) ?? [],
      defaultOption: null,
    }));

  const life = ctx.lifeEventRules
    .toSorted(compareIds)
    .filter((rule) => {
      const probability = rule.probability(state, year, ctx);
      if (!(probability >= 0 && probability <= 1)) {
        throw new SimulationInputError(
          `人生の節目 ${rule.id} の確率が 0〜1 の範囲外です（${year}年: ${probability}）`,
        );
      }
      return Rng.forStream(ctx.seed, year, "life-event", rule.id).chance(probability);
    })
    .map((rule) => {
      const optionIds = rule.optionIds ?? [];
      const defaultOption = rule.defaultOption?.(state, year, ctx) ?? null;
      if (defaultOption !== null && !optionIds.includes(defaultOption)) {
        throw new SimulationInputError(
          `人生の節目 ${rule.id} の既定の選択肢 ${defaultOption} が選択肢にありません`,
        );
      }
      return { id: rule.id, origin: "life" as const, optionIds, defaultOption };
    });

  return [...history, ...life];
}

/**
 * 選択の履歴にある回答を、その年に起きたイベントに結びつける。
 * 履歴とデータが食い違う（起きていないイベントへの回答、存在しない選択肢）場合は、
 * 黙って結果をずらさず例外にする（セーブデータの再現性を守るため）。
 */
function attachResponses(
  detected: readonly DetectedEvent[],
  choice: TurnChoice | undefined,
  year: number,
): FiredEvent[] {
  const pending = new Map(
    (choice?.eventResponses ?? []).map((response) => [response.eventId, response.optionId]),
  );
  const fired = detected.map((event): FiredEvent => {
    const optionId = pending.get(event.id);
    if (optionId === undefined) {
      return {
        id: event.id,
        origin: event.origin,
        response: null,
        appliedOption: event.defaultOption,
      };
    }
    if (!event.optionIds.includes(optionId)) {
      throw new SimulationInputError(
        `${year}年のイベント ${event.id} に選択肢 ${optionId} はありません`,
      );
    }
    pending.delete(event.id);
    return { id: event.id, origin: event.origin, response: optionId, appliedOption: optionId };
  });
  const [unmatched] = pending.keys();
  if (unmatched !== undefined) {
    throw new SimulationInputError(
      `${year}年の選択の履歴にあるイベント ${unmatched} は、この年に発生していません`,
    );
  }
  return fired;
}

export function resolveInterrupts(
  state: GameState,
  year: number,
  ctx: SimulationContext,
  choice: TurnChoice | undefined,
): FiredEvent[] {
  return attachResponses(detectInterrupts(state, year, ctx), choice, year);
}
