import type { IndicatorValues } from "@toki/engine";
import type { IndicatorSeries } from "@toki/schema";
import { KindBadge } from "./badges";
import { formatIndicator } from "./format";

/**
 * 街・日本・アメリカ・世界の、その年の指標（ダッシュボード、P6）。値はエンジンの状態（史実モードはデータの値）で、
 * 種類（史実・予測など）の札を付ける（ルール2）。
 */

function IndicatorTable({
  title,
  values,
  meta,
}: {
  readonly title: string;
  readonly values: IndicatorValues;
  readonly meta: ReadonlyMap<string, IndicatorSeries>;
}) {
  const ids = Object.keys(values).sort();
  return (
    <>
      <h3>{title}</h3>
      {ids.length === 0 ? (
        <p className="small muted">
          この年の値はありません（データの期間の外です。未来の国・地域の指標は P7
          の未来シナリオで計算します）。
        </p>
      ) : (
        <table className="compare">
          <tbody>
            {ids.map((id) => {
              const value = values[id];
              const series = meta.get(id);
              if (value === undefined) return null;
              return (
                <tr key={id}>
                  <th title={series?.note}>{series?.title ?? id}</th>
                  <td>
                    {formatIndicator(value.value, series?.unit ?? "")}{" "}
                    <KindBadge kind={value.kind} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}

export function IndicatorsPanel({
  year,
  placeName,
  region,
  japan,
  us,
  world,
  meta,
}: {
  readonly year: number;
  readonly placeName: string;
  readonly region: IndicatorValues;
  readonly japan: IndicatorValues;
  readonly us: IndicatorValues;
  readonly world: IndicatorValues;
  readonly meta: ReadonlyMap<string, IndicatorSeries>;
}) {
  return (
    <section className="panel">
      <h2>{year}年の指標</h2>
      <IndicatorTable title={`街（${placeName}）`} values={region} meta={meta} />
      <IndicatorTable title="日本" values={japan} meta={meta} />
      <IndicatorTable title="アメリカ" values={us} meta={meta} />
      <IndicatorTable title="世界" values={world} meta={meta} />
    </section>
  );
}
