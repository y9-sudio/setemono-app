import { concernsRegion } from "@toki/engine";
import type { EventCard, SourceRecord } from "@toki/schema";
import { useState } from "react";
import { cardPlaceName } from "../../game/homePlaces";
import { KindBadge } from "../dashboard/badges";

/**
 * 事実カード（D7の②、P6）。その年までの出来事のカードを、新しい順に出典つきで並べる。その年のものを上に目立たせる。
 */

const LAYER_LABELS: Readonly<Record<EventCard["layer"], string>> = {
  world: "世界",
  country: "国",
  region: "地域",
  local: "市町村・街区",
};

/** 1枚のカード。出典を必ず付ける（ルール1）。mark は、グラフの番号など、題の前に付ける印。 */
export function FactCard({
  card,
  year,
  sources,
  mark,
}: {
  readonly card: EventCard;
  readonly year: number;
  readonly sources: ReadonlyMap<string, SourceRecord>;
  readonly mark?: string;
}) {
  const current = Number(card.date.slice(0, 4)) === year;
  return (
    <article className={`fact-card${current ? " current" : ""}`}>
      <h3>
        {mark !== undefined && `${mark} `}
        {card.title} <KindBadge kind={card.kind} />
      </h3>
      <p className="small muted">
        {card.date}・{LAYER_LABELS[card.layer]}（{cardPlaceName(card.place)}）
        {current && "・この年の出来事"}
      </p>
      <p className="small">{card.summary}</p>
      <ul className="small sources">
        {card.sources.map((ref) => {
          const record = sources.get(ref.sourceId);
          return (
            <li key={`${ref.sourceId}-${ref.locator ?? ""}`}>
              出典：
              {record === undefined ? (
                ref.sourceId
              ) : (
                <a href={record.url} target="_blank" rel="noreferrer">
                  {record.publisher}「{record.title}」
                </a>
              )}
              {ref.locator !== undefined && `（${ref.locator}）`}・{ref.accessedOn}取得
            </li>
          );
        })}
      </ul>
    </article>
  );
}

export function FactCardsPanel({
  cards,
  year,
  sources,
  homePlace,
}: {
  readonly cards: readonly EventCard[];
  readonly year: number;
  readonly sources: ReadonlyMap<string, SourceRecord>;
  readonly homePlace: string;
}) {
  const [neighbours, setNeighbours] = useState(false);
  const shown = cards
    .filter(
      (card) =>
        Number(card.date.slice(0, 4)) <= year &&
        (neighbours || concernsRegion(card.place, homePlace)),
    )
    .toSorted((a, b) => b.date.localeCompare(a.date));
  return (
    <section className="panel">
      <h2>事実カード（{year}年まで）</h2>
      <label className="toggle small">
        <input
          type="checkbox"
          checked={neighbours}
          onChange={(e) => {
            setNeighbours(e.target.checked);
          }}
        />
        周りの市町の出来事も見る
      </label>
      {shown.length === 0 && (
        <p className="small muted">この年までの出来事のカードはありません。</p>
      )}
      {shown.map((card) => {
        return <FactCard key={card.id} card={card} year={year} sources={sources} />;
      })}
    </section>
  );
}
