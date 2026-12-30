import { MANUFACTURING_WORKERS } from "@toki/engine";
import type { EventCard, IndicatorSeries, SourceRecord } from "@toki/schema";
import { useState } from "react";
import { cardPlaceName } from "../../game/homePlaces";
import { niceTicks, shortNumber } from "../compare/chartScale";
import { SERIES_COLORS } from "../compare/metrics";
import { FactCard } from "../timeline/FactCardsPanel";
import { KindBadge } from "./badges";
import { formatIndicator } from "./format";
import {
  markRows,
  townIndustryCards,
  workerPoints,
  workerRuns,
  type WorkerPoint,
} from "./townIndustry";

/**
 * 街の産業のうつりかわり（P22）。工場などの製造業で働く人の実際の数と、産業の出来事のカードを、同じ年の軸に並べる。
 * その年より後のことは出さない。出来事が数を動かしたとは言い切らない（合併や調べ方の変化でも動くため）。
 */

const WIDTH = 600;
const HEIGHT = 190;
const M = { left: 52, right: 16, top: 34, bottom: 22 };

/** 番号の字の幅。これより近い番号は、下の段にずらす */
const MARK_WIDTH = 22;

interface Mark {
  readonly label: string;
  readonly year: number;
  readonly title: string;
}

function WorkersChart({
  points,
  marks,
  endYear,
  title,
}: {
  readonly points: readonly WorkerPoint[];
  readonly marks: readonly Mark[];
  readonly endYear: number;
  readonly title: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const startYear = points[0]?.year ?? endYear;
  const span = Math.max(1, endYear - startYear);
  const max = Math.max(...points.map((p) => p.value)) * 1.06;
  const x = (year: number) => M.left + ((year - startYear) / span) * (WIDTH - M.left - M.right);
  const y = (value: number) => M.top + ((max - value) / max) * (HEIGHT - M.top - M.bottom);
  const runs = workerRuns(points);
  const shownMarks = marks.filter((mark) => mark.year >= startYear && mark.year <= endYear);
  const rows = markRows(
    shownMarks.map((mark) => x(mark.year)),
    MARK_WIDTH,
  );
  const placed = shownMarks.map((mark, i) => ({ ...mark, row: rows[i] ?? 0 }));
  const value = points.find((p) => p.year === hover)?.value;
  return (
    <figure className="compare-chart">
      <figcaption>
        {title}
        <span className="small muted">（人）</span> <KindBadge kind="fact" />
      </figcaption>
      <div className="chart-wrap">
        <svg
          viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT)}`}
          role="img"
          aria-label={`${title}（${String(startYear)}年から${String(endYear)}年まで）`}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - rect.left) / rect.width) * WIDTH;
            const at = Math.round(startYear + ((px - M.left) / (WIDTH - M.left - M.right)) * span);
            setHover(Math.max(startYear, Math.min(endYear, at)));
          }}
          onPointerLeave={() => {
            setHover(null);
          }}
        >
          {niceTicks(0, max, 3).map((t) => (
            <g key={`y${String(t)}`}>
              <line x1={M.left} x2={WIDTH - M.right} y1={y(t)} y2={y(t)} className="chart-grid" />
              <text x={M.left - 6} y={y(t) + 4} textAnchor="end" className="chart-axis">
                {shortNumber(t, "人")}
              </text>
            </g>
          ))}
          {niceTicks(startYear, endYear, 5)
            .filter((t) => Number.isInteger(t))
            .map((t) => (
              <text
                key={`x${String(t)}`}
                x={x(t)}
                y={HEIGHT - 6}
                textAnchor="middle"
                className="chart-axis"
              >
                {t}
              </text>
            ))}
          {placed.map((mark) => (
            <g key={mark.label}>
              <line
                x1={x(mark.year)}
                x2={x(mark.year)}
                y1={mark.row === 0 ? 14 : 28}
                y2={HEIGHT - M.bottom}
                className="chart-divergence"
              />
              <text
                x={x(mark.year)}
                y={mark.row === 0 ? 11 : 25}
                textAnchor="middle"
                className="chart-label chart-mark"
              >
                {mark.label}
              </text>
            </g>
          ))}
          {runs.map((run) =>
            run.length === 1 ? (
              <circle
                key={run[0]?.year}
                cx={x(run[0]?.year ?? startYear)}
                cy={y(run[0]?.value ?? 0)}
                r={4}
                fill={SERIES_COLORS.a}
              />
            ) : (
              <polyline
                key={run[0]?.year}
                points={run.map((p) => `${String(x(p.year))},${String(y(p.value))}`).join(" ")}
                fill="none"
                stroke={SERIES_COLORS.a}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ),
          )}
          {hover !== null && (
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={M.top}
              y2={HEIGHT - M.bottom}
              className="chart-crosshair"
            />
          )}
          {hover !== null && value !== undefined && (
            <circle
              cx={x(hover)}
              cy={y(value)}
              r={4}
              fill={SERIES_COLORS.a}
              stroke="#fff"
              strokeWidth={2}
            />
          )}
        </svg>
        {hover !== null && (
          <div
            className="chart-tooltip"
            style={{ left: `${String((x(hover) / WIDTH) * 100)}%` }}
            role="status"
          >
            <div className="small muted">{hover}年</div>
            <div>
              <strong>{value === undefined ? "値がない年" : formatIndicator(value, "人")}</strong>
            </div>
            {marks
              .filter((mark) => mark.year === hover)
              .map((mark) => (
                <div key={mark.label} className="small">
                  {mark.label} {mark.title}
                </div>
              ))}
          </div>
        )}
      </div>
    </figure>
  );
}

export function TownIndustryPanel({
  homePlace,
  year,
  cards,
  meta,
  sources,
}: {
  readonly homePlace: string;
  readonly year: number;
  readonly cards: readonly EventCard[];
  readonly meta: ReadonlyMap<string, IndicatorSeries>;
  readonly sources: ReadonlyMap<string, SourceRecord>;
}) {
  const name = cardPlaceName(homePlace);
  const points = workerPoints(
    meta.get(`${homePlace.toLowerCase()}.${MANUFACTURING_WORKERS}`),
    year,
  );
  const { local, national } = townIndustryCards(cards, homePlace, year);
  const marked = local.map((card, i) => ({ card, label: `[${String(i + 1)}]` }));
  return (
    <section className="panel">
      <h2>
        街の産業のうつりかわり（{year}年まで・{name}）
      </h2>
      {points.length < 2 ? (
        <p className="small muted">
          工場で働く人の数のグラフは、街ごとの統計がある1980年から、2年分の値がそろうと出ます。
        </p>
      ) : (
        <>
          <WorkersChart
            points={points}
            marks={marked.map(({ card, label }) => ({
              label,
              year: Number(card.date.slice(0, 4)),
              title: card.title,
            }))}
            endYear={year}
            title={`${name}の工場などで働く人`}
          />
          <p className="small muted">
            番号は、下の出来事のカードの番号です（{points[0]?.year}
            年より前の出来事は、グラフには出ません）。同じ時期に起きたことを並べたもので、その出来事だけが数を動かしたとは限りません。景気や市町村の合併、調べ方の変化でも動き、1年だけ大きく上下するところは、調べ方の違いのことがあります。
          </p>
        </>
      )}
      {marked.length === 0 && (
        <p className="small muted">この年までの、{name}の産業の出来事のカードはありません。</p>
      )}
      {marked.map(({ card, label }) => (
        <FactCard key={card.id} card={card} year={year} sources={sources} mark={label} />
      ))}
      {national.length > 0 && (
        <details>
          <summary>全国の産業の出来事（{national.length}枚）</summary>
          {national.map((card) => (
            <FactCard key={card.id} card={card} year={year} sources={sources} />
          ))}
        </details>
      )}
    </section>
  );
}
