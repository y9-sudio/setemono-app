import { eventOptionLabel, LIFE_EVENT_LABELS_JA, officeText, type FiredEvent } from "@toki/engine";
import type { EventCard } from "@toki/schema";
import { GameRuleBadge, KindBadge } from "../dashboard/badges";

/** その年の割り込みイベント（歴史的出来事と人生の節目）。選択肢のある節目はその場で選べる。 */
export function EventPanel({
  events,
  homePlace,
  year,
  cards,
  locked = false,
  onRespond,
}: {
  readonly events: readonly FiredEvent[];
  /** 舞台の市町（町なら、市長を町長と書く） */
  readonly homePlace: string;
  readonly year: number;
  /** 始まりの年より前の年（見るだけで、選べない） */
  readonly locked?: boolean;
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
          const options = Object.keys(label?.options ?? {});
          return (
            <li key={event.id}>
              <strong>{officeText(label?.title ?? event.id, homePlace)}</strong> <GameRuleBadge />
              {options.length > 0 && (
                <div className="options">
                  {options.map((id) => (
                    <button
                      key={id}
                      type="button"
                      disabled={locked}
                      className={event.appliedOption === id ? "selected" : ""}
                      onClick={() => {
                        onRespond(event.id, id);
                      }}
                    >
                      {officeText(eventOptionLabel(event.id, id, year), homePlace)}
                    </button>
                  ))}
                  {event.response === null && !locked && (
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
