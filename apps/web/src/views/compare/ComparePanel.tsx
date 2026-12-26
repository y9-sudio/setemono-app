import type { YearRecord } from "@toki/engine";
import type { IndicatorSeries } from "@toki/schema";
import { useState } from "react";
import { firstDivergenceYear } from "../../game/session";
import { KindBadge } from "../dashboard/badges";
import { formatIndicator } from "../dashboard/format";
import { CompareChart } from "./CompareChart";
import { compareMetrics, metricSeries, SERIES_COLORS, tableYears } from "./metrics";

/** 比べる候補（いま遊んでいるゲーム、またはセーブ）。 */
export interface CompareCandidate {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
}

/** 候補を計算した結果（計算できなかったときは理由）。 */
export type Resolved =
  | { readonly records: readonly YearRecord[]; readonly error: null }
  | { readonly records: null; readonly error: string };

/**
 * 「もしも」の分岐比較（P7。D7④）。2つの計算（同じセーブから分けた2つの分岐など）を、年ごとのグラフと表で並べる。
 * 分かれた年（状態が最初に違った年）に印を付ける。
 */
export function ComparePanel({
  candidates,
  initialA,
  initialB,
  meta,
  homePlace,
  resolve,
}: {
  readonly candidates: readonly CompareCandidate[];
  /** 候補を計算する（選んだ2つだけを計算する） */
  readonly resolve: (id: string) => Resolved;
  readonly initialA: string | undefined;
  readonly initialB: string | undefined;
  readonly meta: ReadonlyMap<string, IndicatorSeries>;
  readonly homePlace: string;
}) {
  const [aId, setAId] = useState(initialA ?? candidates[0]?.id ?? "");
  const [bId, setBId] = useState(initialB ?? candidates[1]?.id ?? candidates[0]?.id ?? "");
  const metrics = compareMetrics(meta, homePlace);
  const [tableMetricId, setTableMetricId] = useState(metrics[0]?.id ?? "");
  const a = candidates.find((c) => c.id === aId);
  const b = candidates.find((c) => c.id === bId);

  const picker = (label: "A" | "B", value: string, onChange: (id: string) => void) => (
    <label>
      <span
        className="swatch-line"
        style={{ background: label === "A" ? SERIES_COLORS.a : SERIES_COLORS.b }}
      />
      {label}
      <select
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
        }}
      >
        {candidates.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>
    </label>
  );

  const header = (
    <>
      <h2>分岐の比較</h2>
      <p className="small muted">
        同じセーブから分けた2つの分岐（または2つのセーブ）を並べます。セーブの「ここで分岐」で分岐を作ってから、ここで選んでください。
      </p>
      <div className="controls">
        {picker("A", aId, setAId)}
        {picker("B", bId, setBId)}
      </div>
    </>
  );

  if (candidates.length < 2) {
    return (
      <section className="panel compare-view">
        {header}
        <p className="small">
          比べるには、セーブが1つ以上必要です（いまのゲームとセーブを比べられます）。
        </p>
      </section>
    );
  }
  const resolvedA = a === undefined ? undefined : resolve(a.id);
  const resolvedB = b === undefined ? undefined : resolve(b.id);
  if (
    a === undefined ||
    b === undefined ||
    resolvedA?.records == null ||
    resolvedB?.records == null
  ) {
    return (
      <section className="panel compare-view">
        {header}
        {[
          { c: a, r: resolvedA },
          { c: b, r: resolvedB },
        ].map(({ c, r }) =>
          c === undefined || r?.error == null ? null : (
            <p key={c.id} className="small negative">
              {c.label}：計算できませんでした（{r.error}）
            </p>
          ),
        )}
      </section>
    );
  }
  const recordsA = resolvedA.records;
  const recordsB = resolvedB.records;
  const divergence = firstDivergenceYear(recordsA, recordsB);
  const startYear = Math.min(recordsA[0]?.year ?? 0, recordsB[0]?.year ?? 0);
  const endYear = Math.max(
    recordsA[recordsA.length - 1]?.year ?? 0,
    recordsB[recordsB.length - 1]?.year ?? 0,
  );
  const tableMetric = metrics.find((m) => m.id === tableMetricId) ?? metrics[0];

  return (
    <section className="panel compare-view">
      {header}
      <dl className="facts small">
        <dt>A</dt>
        <dd>{a.detail}</dd>
        <dt>B</dt>
        <dd>{b.detail}</dd>
        <dt>分かれた年</dt>
        <dd>
          {divergence === null
            ? "2つの計算は、すべての年で同じです。"
            : `${String(divergence)}年（それより前の年は、主人公・街・国の状態がまったく同じ）`}
        </dd>
      </dl>
      <p className="small muted">
        線：A（青）と
        B（橙）。実線は史実・ゲームの計算、破線は公式推計・シナリオ・改変世界の値です（表の札で種類を確かめられます）。
      </p>
      <div className="compare-grid">
        {metrics.map((metric) => (
          <CompareChart
            key={metric.id}
            title={metric.title}
            unit={metric.unit}
            a={metricSeries(recordsA, metric)}
            b={metricSeries(recordsB, metric)}
            startYear={startYear}
            endYear={endYear}
            divergence={divergence}
          />
        ))}
      </div>

      {tableMetric !== undefined && (
        <>
          <h3>表で見る</h3>
          <label className="small">
            指標{" "}
            <select
              value={tableMetric.id}
              onChange={(e) => {
                setTableMetricId(e.target.value);
              }}
            >
              {metrics.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </label>
          <table className="compare">
            <thead>
              <tr>
                <th>年</th>
                <th>A</th>
                <th>B</th>
                <th>B − A</th>
              </tr>
            </thead>
            <tbody>
              {tableYears(startYear, endYear, divergence).map((year) => {
                const ra = recordsA.find((r) => r.year === year);
                const rb = recordsB.find((r) => r.year === year);
                const va = ra === undefined ? undefined : tableMetric.value(ra);
                const vb = rb === undefined ? undefined : tableMetric.value(rb);
                return (
                  <tr key={year} className={year === divergence ? "selected" : ""}>
                    <th>
                      {year}
                      {year === divergence && <span className="small">（分岐）</span>}
                    </th>
                    <td>
                      {va === undefined ? "—" : formatIndicator(va.value, tableMetric.unit)}{" "}
                      {va?.kind !== undefined && <KindBadge kind={va.kind} />}
                    </td>
                    <td>
                      {vb === undefined ? "—" : formatIndicator(vb.value, tableMetric.unit)}{" "}
                      {vb?.kind !== undefined && <KindBadge kind={vb.kind} />}
                    </td>
                    <td>
                      {va === undefined || vb === undefined
                        ? "—"
                        : formatIndicator(vb.value - va.value, tableMetric.unit)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
