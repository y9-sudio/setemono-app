import {
  eventOptionLabel,
  LIFE_EVENT_LABELS_JA,
  officeText,
  stageLabelIn,
  type YearRecord,
} from "@toki/engine";
import type { EventCard } from "@toki/schema";

/** 年表：節目や出来事のあった年の一覧。クリックでその年を表示する。 */
export function YearLogList({
  records,
  cards,
  homePlace,
  selectedYear,
  onSelect,
}: {
  readonly records: readonly YearRecord[];
  readonly cards: ReadonlyMap<string, EventCard>;
  /** 舞台の市町（町なら、市長を町長と書く） */
  readonly homePlace: string;
  readonly selectedYear: number;
  readonly onSelect: (year: number) => void;
}) {
  const rows = records.filter((record) => record.log.events.length > 0);
  return (
    <section className="panel">
      <h2>年表</h2>
      <ol className="timeline">
        {rows.map((record) => (
          <li key={record.year} className={record.year === selectedYear ? "selected" : ""}>
            <button
              type="button"
              onClick={() => {
                onSelect(record.year);
              }}
            >
              {record.year}年
              {record.state.protagonist.age !== null &&
                `（${record.state.protagonist.age}歳・${stageLabelIn(record.state.protagonist.stage, record.year)}）`}
            </button>
            ：
            {record.log.events
              .map((event) => {
                if (event.origin === "history") return cards.get(event.id)?.title ?? event.id;
                const label = LIFE_EVENT_LABELS_JA[event.id];
                const option =
                  event.appliedOption === null
                    ? ""
                    : `→${eventOptionLabel(event.id, event.appliedOption, record.year)}`;
                return officeText(`${label?.title ?? event.id}${option}`, homePlace);
              })
              .join("、")}
          </li>
        ))}
      </ol>
    </section>
  );
}
