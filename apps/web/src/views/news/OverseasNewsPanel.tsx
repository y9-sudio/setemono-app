import type { GameState, YearRecord } from "@toki/engine";
import type { EventCard, IndicatorSeries, SpilloverRule } from "@toki/schema";
import { KindBadge } from "../dashboard/badges";
import { formatIndicator } from "../dashboard/format";
import { usCounterpart } from "./spillover";

/**
 * 海外ニュース（P6、D11）。その年の世界・アメリカの出来事、アメリカの主な指標の動き、
 * アメリカ → 日本の波及ルール（遅れ年数・強さ・検証の有無）と、遅れをずらして並べた両国の値。
 */

/** アメリカの主な指標（前の年からの変化も出す）。 */
const US_HEADLINES = [
  "us.real_gdp",
  "us.unemployment_rate",
  "us.cpi",
  "us.federal_funds_rate",
  "us.treasury_10y_yield",
  "us.house_price_index",
] as const;

/** 前の年からの変化を「伸び率（%）」で見る指標（それ以外は差で見る）。 */
const GROWTH_INDICATORS = new Set(["us.real_gdp", "us.cpi", "us.house_price_index"]);

function change(id: string, now: number, before: number): string {
  if (GROWTH_INDICATORS.has(id)) {
    const rate = (now / before - 1) * 100;
    return `前年比 ${rate >= 0 ? "+" : ""}${rate.toFixed(1)}%`;
  }
  const diff = now - before;
  return `前年から ${diff >= 0 ? "+" : ""}${diff.toFixed(2)}ポイント`;
}

function valueAt(records: readonly YearRecord[], year: number, country: "JP" | "US", id: string) {
  return records.find((r) => r.year === year)?.state.countries[country].indicators[id];
}

export function OverseasNewsPanel({
  year,
  state,
  previous,
  records,
  cards,
  rules,
  meta,
}: {
  readonly year: number;
  readonly state: GameState;
  readonly previous: GameState | undefined;
  readonly records: readonly YearRecord[];
  readonly cards: readonly EventCard[];
  readonly rules: readonly SpilloverRule[];
  readonly meta: ReadonlyMap<string, IndicatorSeries>;
}) {
  const news = cards.filter(
    (card) =>
      Number(card.date.slice(0, 4)) === year && (card.layer === "world" || card.place === "US"),
  );
  const us = state.countries.US.indicators;
  return (
    <section className="panel">
      <h2>海外ニュース（{year}年）</h2>
      <h3>世界・アメリカの出来事</h3>
      {news.length === 0 ? (
        <p className="small muted">この年の出来事のカードはありません。</p>
      ) : (
        <ul className="events">
          {news.map((card) => (
            <li key={card.id}>
              <strong>{card.title}</strong> <KindBadge kind={card.kind} />
              <p className="small">{card.summary}</p>
            </li>
          ))}
        </ul>
      )}

      <h3>アメリカの主な指標</h3>
      {Object.keys(us).length === 0 ? (
        <p className="small muted">
          この年の値はありません（実績・公式推計・シナリオの計算のどれもない年です）。
        </p>
      ) : (
        <table className="compare">
          <tbody>
            {US_HEADLINES.map((id) => {
              const now = us[id];
              const before = previous?.countries.US.indicators[id];
              const series = meta.get(id);
              if (now === undefined) return null;
              return (
                <tr key={id}>
                  <th>{series?.title ?? id}</th>
                  <td>
                    {formatIndicator(now.value, series?.unit ?? "")} <KindBadge kind={now.kind} />
                    {before !== undefined && (
                      <span className="small muted">（{change(id, now.value, before.value)}）</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <h3>アメリカから日本への波及（遅れて届く変化）</h3>
      <p className="small muted">
        遅れ年数は過去のデータで推定した値。「日本が先行」は、日本で先に起きた変化です。検証済みでないルールは、遅れを過去のデータで確かめられていません。日本の実績より後の年は、検証済みのルール（または「架空波及」の設定）で、アメリカの変化を遅れ年数だけずらして日本に運びます（シナリオ）。
      </p>
      <table className="compare">
        <thead>
          <tr>
            <th>変化</th>
            <th>遅れ</th>
            <th>アメリカ</th>
            <th>日本（{year}年）</th>
          </tr>
        </thead>
        <tbody>
          {rules.map((rule) => {
            const lag = rule.lagYears.estimate;
            const japanId = rule.affects[0]?.indicator ?? "";
            const usId = usCounterpart(japanId);
            const usYear = year - lag;
            const usValue = valueAt(records, usYear, "US", usId);
            const jpValue = state.countries.JP.indicators[japanId];
            const unit = meta.get(japanId)?.unit ?? "";
            return (
              <tr key={rule.id}>
                <th>
                  {rule.trend}{" "}
                  <span className={`badge ${rule.verified ? "badge-fact" : "badge-nodata"}`}>
                    {rule.verified ? "検証済み" : "未検証"}
                  </span>
                </th>
                <td>
                  {lag >= 0 ? `アメリカが約${String(lag)}年先行` : `日本が約${String(-lag)}年先行`}
                  <span className="small muted">
                    （{rule.lagYears.min}〜{rule.lagYears.max}年、強さ {rule.strength}）
                  </span>
                </td>
                <td>
                  {usValue === undefined ? (
                    <span className="muted">{usYear}年：—</span>
                  ) : (
                    <>
                      {usYear}年：{formatIndicator(usValue.value, unit)}
                    </>
                  )}
                </td>
                <td>
                  {jpValue === undefined ? (
                    <span className="muted">—</span>
                  ) : (
                    <>
                      {formatIndicator(jpValue.value, unit)} <KindBadge kind={jpValue.kind} />
                    </>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
