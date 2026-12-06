import type { MajorityComparison } from "@toki/engine";
import { KindBadge } from "./badges";
import { yen } from "./format";

function format(value: number, unit: string): string {
  return unit === "円/年" ? yen(value) : `${Math.round(value * 10) / 10}${unit}`;
}

/** 実際の多数派との比較（D7 ③）。 */
export function ComparisonPanel({
  comparisons,
}: {
  readonly comparisons: readonly MajorityComparison[];
}) {
  return (
    <section className="panel">
      <h2>実際の多数派と比べる</h2>
      {comparisons.length === 0 ? (
        <p className="muted">この年に比べる項目はありません。</p>
      ) : (
        <table className="compare">
          <thead>
            <tr>
              <th>項目</th>
              <th>あなた</th>
              <th>多数派（統計）</th>
            </tr>
          </thead>
          <tbody>
            {comparisons.map((c) => (
              <tr key={c.metric}>
                <th title={c.basis}>{c.metric}</th>
                <td>
                  {c.unit === "%"
                    ? c.protagonist === 100
                      ? "はい"
                      : "いいえ"
                    : format(c.protagonist, c.unit)}
                </td>
                <td>
                  {format(c.majority, c.unit)} <KindBadge kind={c.majorityKind} />
                  <div className="small muted">{c.basis}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
