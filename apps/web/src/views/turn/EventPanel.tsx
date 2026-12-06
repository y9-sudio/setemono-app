import { LIFE_EVENT_LABELS_JA, type FiredEvent } from "@toki/engine";
import type { EventCard } from "@toki/schema";
import { GameRuleBadge, KindBadge } from "../dashboard/badges";

/** その年の割り込みイベント（歴史的出来事と人生の節目）。選択肢のある節目はその場で選べる。 */
export function EventPanel({
  events,
  cards,
  onRespond,
}: {
  readonly events: readonly FiredEvent[];
  readonly cards: ReadonlyMap<string, EventCard>;
  readonly onRespond: (eventId: string, optionId: string) => void;
}) {
  if (events.length === 0) {
    return (
      <section className="panel">
        <h2>この年の出来事</h2>
        <p className="muted">特にありません。</p>
      </section>
    );
  }
  return (
    <section className="panel">
      <h2>この年の出来事</h2>
      <ul className="events">
        {events.map((event) => {
          if (event.origin === "history") {
            const card = cards.get(event.id);
            return (
              <li key={event.id}>
                <strong>{card?.title ?? event.id}</strong> {card && <KindBadge kind={card.kind} />}
                {card && <p className="small">{card.summary}</p>}
              </li>
            );
          }
          const label = LIFE_EVENT_LABELS_JA[event.id];
          const options = Object.entries(label?.options ?? {});
          return (
            <li key={event.id}>
              <strong>{label?.title ?? event.id}</strong> <GameRuleBadge />
              {options.length > 0 && (
                <div className="options">
                  {options.map(([id, text]) => (
                    <button
                      key={id}
                      type="button"
                      className={event.appliedOption === id ? "selected" : ""}
                      onClick={() => {
                        onRespond(event.id, id);
                      }}
                    >
                      {text}
                    </button>
                  ))}
                  {event.response === null && (
                    <span className="small muted">（未回答：既定の選び方）</span>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
