import { OTHER_COUNTRIES, type IndicatorValues, type OtherCountry } from "@toki/engine";
import type { IndicatorSeries } from "@toki/schema";
import { cardPlaceName } from "../../game/homePlaces";
import { KindBadge } from "./badges";
import { formatIndicator } from "./format";

/**
 * 街・日本・アメリカ・世界と、中国・韓国・ドイツ（折りたたみ。P19）の、その年の指標（ダッシュボード、P6）。値はエンジンの状態（史実モードはデータの値）で、
 * 種類（史実・予測など）の札を付ける（ルール2）。
 */

function IndicatorTable({
  title,
  values,
  base = {},
  meta,
}: {
  readonly title: string;
  readonly values: IndicatorValues;
  /** 主人公の影響で変わった指標の、もとの値（D8） */
  readonly base?: IndicatorValues;
  readonly meta: ReadonlyMap<string, IndicatorSeries>;
}) {
  const ids = Object.keys(values).sort();
  return (
    <>
      <h3>{title}</h3>
      {ids.length === 0 ? (
        <p className="small muted">
          この年の値はありません（実績・公式推計・シナリオの計算のどれもない年です。推測では埋めません）。
        </p>
      ) : (
        <table className="compare">
          <tbody>
            {ids.map((id) => {
              const value = values[id];
              const series = meta.get(id);
              if (value === undefined) return null;
              const original = base[id];
              return (
                <tr key={id}>
                  <th title={series?.note}>{series?.title ?? id}</th>
                  <td>
                    {formatIndicator(value.value, series?.unit ?? "")}{" "}
                    <KindBadge kind={value.kind} />
                    {original !== undefined && (
                      <span className="small muted">
                        <br />
                        主人公の影響がなければ {formatIndicator(
                          original.value,
                          series?.unit ?? "",
                        )}{" "}
                        <KindBadge kind={original.kind} />
                      </span>
                    )}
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
  regionBase,
  japan,
  us,
  others,
  world,
  meta,
}: {
  readonly year: number;
  readonly placeName: string;
  readonly region: IndicatorValues;
  readonly regionBase: IndicatorValues;
  readonly japan: IndicatorValues;
  readonly us: IndicatorValues;
  /** 中国・韓国・ドイツ（P19） */
  readonly others: Readonly<Record<OtherCountry, { readonly indicators: IndicatorValues }>>;
  readonly world: IndicatorValues;
  readonly meta: ReadonlyMap<string, IndicatorSeries>;
}) {
  return (
    <section className="panel">
      <h2>{year}年の指標</h2>
      <IndicatorTable title={`街（${placeName}）`} values={region} base={regionBase} meta={meta} />
      <IndicatorTable title="日本" values={japan} meta={meta} />
      <IndicatorTable title="アメリカ" values={us} meta={meta} />
      <IndicatorTable title="世界" values={world} meta={meta} />
      <details>
        <summary>{OTHER_COUNTRIES.map(cardPlaceName).join("・")}の指標を見る</summary>
        {OTHER_COUNTRIES.map((country) => (
          <IndicatorTable
            key={country}
            title={cardPlaceName(country)}
            values={others[country].indicators}
            meta={meta}
          />
        ))}
      </details>
    </section>
  );
}
