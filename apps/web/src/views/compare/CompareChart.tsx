import { useState } from "react";
import { formatIndicator } from "../dashboard/format";
import { SERIES_COLORS, type MetricPoint } from "./metrics";

/**
 * 2本の線の比較（P7）。横軸は年、縦軸は1本だけ。A は青、B は橙（検証済みの配色の1・2番目）。
 * 史実・ゲームの計算の区間は実線、推計・シナリオ・改変の区間は破線。分かれた年に縦の点線を引く。
 * 指を置いた年の両方の値を、線の上の吹き出しに出す。
 */

const WIDTH = 600;
const HEIGHT = 170;
const M = { left: 64, right: 22, top: 12, bottom: 22 };

type Series = readonly { readonly year: number; readonly point: MetricPoint }[];

function niceTicks(min: number, max: number, count: number): number[] {
  if (min === max) return [min];
  const raw = (max - min) / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let t = Math.ceil(min / step) * step; t <= max + step * 1e-9; t += step) ticks.push(t);
  return ticks;
}

function shortNumber(value: number, unit: string): string {
  const abs = Math.abs(value);
  if (unit === "円" || unit === "人") {
    if (abs >= 1e8) return `${(value / 1e8).toFixed(abs >= 1e9 ? 0 : 1)}億`;
    if (abs >= 1e4) return `${(value / 1e4).toFixed(abs >= 1e5 ? 0 : 1)}万`;
  }
  if (abs < 1e-9) return "0";
  if (abs >= 1e5) return `${(value / 1e3).toFixed(0)}千`;
  return abs >= 100 ? value.toFixed(0) : abs >= 10 ? value.toFixed(1) : value.toFixed(2);
}

export function CompareChart({
  title,
  unit,
  a,
  b,
  startYear,
  endYear,
  divergence,
}: {
  readonly title: string;
  readonly unit: string;
  readonly a: Series;
  readonly b: Series;
  readonly startYear: number;
  readonly endYear: number;
  readonly divergence: number | null;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const values = [...a, ...b].map((p) => p.point.value);
  if (values.length === 0) {
    return (
      <figure className="compare-chart">
        <figcaption>{title}</figcaption>
        <p className="small muted">この期間には値がありません。</p>
      </figure>
    );
  }
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const pad = (max - min) * 0.06;
  min -= pad;
  max += pad;
  const x = (year: number) =>
    M.left + ((year - startYear) / Math.max(1, endYear - startYear)) * (WIDTH - M.left - M.right);
  const y = (value: number) => M.top + ((max - value) / (max - min)) * (HEIGHT - M.top - M.bottom);
  const yTicks = niceTicks(min, max, 3);
  const xTicks = niceTicks(startYear, endYear, 5).filter((t) => t >= startYear && t <= endYear);

  // 同じ種類（実線／破線）が続く区間を1本の折れ線にする（1年ごとに線を分けると破線の模様が切れて実線に見える）
  const segments = (series: Series, color: string, key: string) => {
    const runs: { dashed: boolean; points: Series[number][] }[] = [];
    series.forEach((p, i) => {
      const prev = series[i - 1];
      const dashed = p.point.kind !== undefined && p.point.kind !== "fact";
      const last = runs[runs.length - 1];
      if (prev === undefined || p.year - prev.year > 5) {
        runs.push({ dashed, points: [p] });
      } else if (last !== undefined && last.dashed === dashed) {
        last.points.push(p);
      } else {
        runs.push({ dashed, points: [prev, p] });
      }
    });
    return runs
      .filter((run) => run.points.length > 1)
      .map((run, i) => (
        <polyline
          key={`${key}-${String(i)}`}
          points={run.points
            .map((p) => `${String(x(p.year))},${String(y(p.point.value))}`)
            .join(" ")}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={run.dashed ? "5 4" : undefined}
        />
      ));
  };
  const endLabel = (series: Series, label: string, other: Series) => {
    const last = series[series.length - 1];
    if (last === undefined) return null;
    const otherLast = other[other.length - 1];
    let ly = y(last.point.value);
    if (otherLast !== undefined && Math.abs(y(otherLast.point.value) - ly) < 11) {
      ly += label === "A" ? -6 : 6;
    }
    return (
      <text x={x(last.year) + 4} y={ly + 4} className="chart-label">
        {label}
      </text>
    );
  };
  const at = (series: Series, year: number) => series.find((p) => p.year === year)?.point;
  const hoverA = hover === null ? undefined : at(a, hover);
  const hoverB = hover === null ? undefined : at(b, hover);

  return (
    <figure className="compare-chart">
      <figcaption>
        {title}
        <span className="small muted">（{unit}）</span>
      </figcaption>
      <div className="chart-wrap">
        <svg
          viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT)}`}
          role="img"
          aria-label={`${title}の比較`}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - rect.left) / rect.width) * WIDTH;
            const year = Math.round(
              startYear + ((px - M.left) / (WIDTH - M.left - M.right)) * (endYear - startYear),
            );
            setHover(Math.max(startYear, Math.min(endYear, year)));
          }}
          onPointerLeave={() => {
            setHover(null);
          }}
        >
          {yTicks.map((t) => (
            <g key={`y${String(t)}`}>
              <line x1={M.left} x2={WIDTH - M.right} y1={y(t)} y2={y(t)} className="chart-grid" />
              <text x={M.left - 6} y={y(t) + 4} textAnchor="end" className="chart-axis">
                {shortNumber(t, unit)}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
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
          {divergence !== null && (
            <g>
              <line
                x1={x(divergence)}
                x2={x(divergence)}
                y1={M.top}
                y2={HEIGHT - M.bottom}
                className="chart-divergence"
              />
              <text x={x(divergence) + 4} y={M.top + 10} className="chart-axis">
                {divergence}年に分岐
              </text>
            </g>
          )}
          {segments(a, SERIES_COLORS.a, "a")}
          {segments(b, SERIES_COLORS.b, "b")}
          {endLabel(a, "A", b)}
          {endLabel(b, "B", a)}
          {hover !== null && (
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={M.top}
              y2={HEIGHT - M.bottom}
              className="chart-crosshair"
            />
          )}
          {hover !== null &&
            [
              { p: hoverA, color: SERIES_COLORS.a, key: "a" },
              { p: hoverB, color: SERIES_COLORS.b, key: "b" },
            ].map(({ p, color, key }) =>
              p === undefined ? null : (
                <circle
                  key={key}
                  cx={x(hover)}
                  cy={y(p.value)}
                  r={4}
                  fill={color}
                  stroke="#fff"
                  strokeWidth={2}
                />
              ),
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
              <strong>{hoverA === undefined ? "—" : formatIndicator(hoverA.value, unit)}</strong>{" "}
              <span className="small muted">A</span>
            </div>
            <div>
              <strong>{hoverB === undefined ? "—" : formatIndicator(hoverB.value, unit)}</strong>{" "}
              <span className="small muted">B</span>
            </div>
          </div>
        )}
      </div>
    </figure>
  );
}
