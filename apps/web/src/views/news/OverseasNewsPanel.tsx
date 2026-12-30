import {
  OTHER_COUNTRIES,
  overseasDemandId,
  type GameState,
  type OtherCountry,
  type YearRecord,
} from "@toki/engine";
import type { EventCard, IndicatorSeries, LeadLag, SpilloverRule } from "@toki/schema";
import { useState } from "react";
import { cardPlaceName } from "../../game/homePlaces";
import { KindBadge } from "../dashboard/badges";
import { formatIndicator } from "../dashboard/format";
import { usCounterpart } from "./spillover";

/**
 * 海外ニュース（P6、D11）。その年の世界と海外の国の出来事と、選んだ国の主な指標の動き。
 * - アメリカ：日本への波及ルール（遅れ年数・強さ・検証の有無）と、遅れをずらして並べた両国の値
 * - 中国・韓国・ドイツ（P19）：日本との先行・遅れ。比べて学ぶための値で、日本の計算には使わない
 * - どの国も、日本からの輸出の割合。中国・韓国・ドイツは、その国の出来事が輸出を通して日本に届く幅も出す（P20）
 */

type OverseasCountry = "US" | OtherCountry;
const OVERSEAS: readonly OverseasCountry[] = ["US", ...OTHER_COUNTRIES];

/** 国ごとの主な指標（前の年からの変化も出す）。 */
const US_HEADLINES = [
  "real_gdp",
  "unemployment_rate",
  "cpi",
  "federal_funds_rate",
  "treasury_10y_yield",
  "house_price_index",
] as const;
const OTHER_HEADLINES = [
  "population",
  "real_gdp",
  "unemployment_rate",
  "cpi",
  "aging_rate",
  "total_fertility_rate",
] as const;

/** 前の年からの変化を「伸び率（%）」で見る指標（それ以外は差で見る）。 */
const GROWTH_INDICATORS = new Set(["population", "real_gdp", "cpi", "house_price_index"]);
/** 単位が % でない指標（変化を「ポイント」と書かない）。 */
const PLAIN_DIFFERENCE = new Set(["total_fertility_rate"]);

function change(name: string, now: number, before: number): string {
  if (GROWTH_INDICATORS.has(name)) {
    const rate = (now / before - 1) * 100;
    return `前年比 ${rate >= 0 ? "+" : ""}${rate.toFixed(1)}%`;
  }
  const diff = now - before;
  const unit = PLAIN_DIFFERENCE.has(name) ? "" : "ポイント";
  return `前年から ${diff >= 0 ? "+" : ""}${diff.toFixed(2)}${unit}`;
}

function valueAt(
  records: readonly YearRecord[],
  year: number,
  country: "JP" | OverseasCountry,
  id: string,
) {
  return records.find((r) => r.year === year)?.state.countries[country].indicators[id];
}

export function OverseasNewsPanel({
  year,
  state,
  previous,
  records,
  cards,
  rules,
  leadLags,
  meta,
  initialCountry = "US",
}: {
  readonly year: number;
  readonly state: GameState;
  readonly previous: GameState | undefined;
  readonly records: readonly YearRecord[];
  readonly cards: readonly EventCard[];
  readonly rules: readonly SpilloverRule[];
  readonly leadLags: readonly LeadLag[];
  readonly meta: ReadonlyMap<string, IndicatorSeries>;
  readonly initialCountry?: OverseasCountry;
}) {
  const [country, setCountry] = useState<OverseasCountry>(initialCountry);
  const news = cards.filter(
    (card) =>
      Number(card.date.slice(0, 4)) === year &&
      (card.layer === "world" || OVERSEAS.some((place) => place === card.place)),
  );
  const values = state.countries[country].indicators;
  const name = cardPlaceName(country);
  return (
    <section className="panel">
      <h2>海外ニュース（{year}年）</h2>
      <h3>世界と海外の国の出来事</h3>
      {news.length === 0 ? (
        <p className="small muted">この年の出来事のカードはありません。</p>
      ) : (
        <ul className="events">
          {news.map((card) => (
            <li key={card.id}>
              <strong>
                {cardPlaceName(card.place)}：{card.title}
              </strong>{" "}
              <KindBadge kind={card.kind} />
              <p className="small">{card.summary}</p>
            </li>
          ))}
        </ul>
      )}

      <div className="controls" role="group" aria-label="国を選ぶ">
        {OVERSEAS.map((place) => (
          <button
            key={place}
            type="button"
            className={place === country ? "selected" : undefined}
            aria-pressed={place === country}
            onClick={() => {
              setCountry(place);
            }}
          >
            {cardPlaceName(place)}
          </button>
        ))}
      </div>
      <h3>{name}の主な指標</h3>
      {Object.keys(values).length === 0 ? (
        <p className="small muted">
          この年の値はありません（実績・公式推計・シナリオの計算のどれもない年です）。
        </p>
      ) : (
        <table className="compare">
          <tbody>
            {(country === "US" ? US_HEADLINES : OTHER_HEADLINES).map((key) => {
              const id = `${country.toLowerCase()}.${key}`;
              const now = values[id];
              const before = previous?.countries[country].indicators[id];
              const series = meta.get(id);
              if (now === undefined) return null;
              return (
                <tr key={id}>
                  <th>{series?.title ?? id}</th>
                  <td>
                    {formatIndicator(now.value, series?.unit ?? "")} <KindBadge kind={now.kind} />
                    {before !== undefined && (
                      <span className="small muted">
                        （{change(key, now.value, before.value)}）
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <ExportLink country={country} state={state} meta={meta} />
      {country === "US" ? (
        <SpilloverTable year={year} state={state} records={records} rules={rules} meta={meta} />
      ) : (
        <LeadLagTable
          country={country}
          year={year}
          records={records}
          items={leadLags.filter((item) => item.country === country)}
          meta={meta}
        />
      )}
    </section>
  );
}

/** 日本からの輸出の割合と、その国の出来事が日本に届く幅（P20）。 */
function ExportLink({
  country,
  state,
  meta,
}: {
  readonly country: OverseasCountry;
  readonly state: GameState;
  readonly meta: ReadonlyMap<string, IndicatorSeries>;
}) {
  const name = cardPlaceName(country);
  const shareId = `jp.export_share_${country.toLowerCase()}`;
  const share = state.countries.JP.indicators[shareId];
  const effect =
    country === "US" ? undefined : state.countries.JP.indicators[overseasDemandId(country)];
  return (
    <>
      <h3>{name}の景気が日本に届く道（輸出）</h3>
      <table className="compare">
        <tbody>
          <tr>
            <th>{meta.get(shareId)?.title ?? `${name}への輸出額`}</th>
            <td>
              {share === undefined ? (
                <span className="muted">—（使える統計は1979年から）</span>
              ) : (
                <>
                  {formatIndicator(share.value, "%")} <KindBadge kind={share.kind} />
                </>
              )}
            </td>
          </tr>
          {country !== "US" && (
            <tr>
              <th>{name}の出来事が日本の需要を動かす幅</th>
              <td>
                {effect === undefined ? (
                  <span className="muted">—（史実の年は実績の数字なので、計算しません）</span>
                ) : (
                  <>
                    {effect.value > 0 ? "+" : ""}
                    {formatIndicator(effect.value, "%")} <KindBadge kind={effect.kind} />
                  </>
                )}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <p className="small muted">
        {country === "US"
          ? "アメリカの景気は、史実に当てはめた強さで日本に直接届きます。輸出の割合よりずっと強いのは、アメリカの景気が世界全体の景気と一緒に動くためです。"
          : `${name}で起きた出来事による需要の増減に、輸出の割合を掛けた分だけ日本に届きます。アメリカの景気や原油から来た分は、日本に直接届いているので入れません。「世界の設定」の改変世界モードで「もしも」を選ぶと動き、選ばないときの未来は0です。`}
      </p>
    </>
  );
}

/** アメリカ → 日本の波及ルール。 */
function SpilloverTable({
  year,
  state,
  records,
  rules,
  meta,
}: {
  readonly year: number;
  readonly state: GameState;
  readonly records: readonly YearRecord[];
  readonly rules: readonly SpilloverRule[];
  readonly meta: ReadonlyMap<string, IndicatorSeries>;
}) {
  return (
    <>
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
    </>
  );
}

function leadText(lag: number, name: string): string {
  if (lag === 0) return "ほぼ同時";
  return lag > 0 ? `${name}が約${String(lag)}年先行` : `日本が約${String(-lag)}年先行`;
}

/** 日本と中国・韓国・ドイツの先行・遅れ（P19）。確かめられたものだけ数字を出す。 */
function LeadLagTable({
  country,
  year,
  records,
  items,
  meta,
}: {
  readonly country: OtherCountry;
  readonly year: number;
  readonly records: readonly YearRecord[];
  readonly items: readonly LeadLag[];
  readonly meta: ReadonlyMap<string, IndicatorSeries>;
}) {
  const name = cardPlaceName(country);
  const unclear = items.filter((item) => !item.verified).map((item) => item.trend);
  const cell = (place: "JP" | OtherCountry, at: number, id: string) => {
    const value = valueAt(records, at, place, id);
    return value === undefined ? (
      <span className="muted">{at}年：—</span>
    ) : (
      <>
        {at}年：{formatIndicator(value.value, meta.get(id)?.unit ?? "")}{" "}
        <KindBadge kind={value.kind} />
      </>
    );
  };
  return (
    <>
      <h3>日本と{name}の先行・遅れ</h3>
      <p className="small muted">
        過去のデータをずらして重ね、いちばんよく合う年数を調べたものです。右の2つの列は、その年数だけずらした年の値です。比べて学ぶためのもので、日本の計算には使いません。金利と為替は、くらべられる長い統計がないため扱っていません。
      </p>
      <table className="compare">
        <thead>
          <tr>
            <th>変化</th>
            <th>先行・遅れ</th>
            <th>{name}</th>
            <th>日本</th>
          </tr>
        </thead>
        <tbody>
          {items
            .filter((item) => item.verified)
            .map((item) => (
              <tr key={item.trend}>
                <th>{item.trend}</th>
                <td>
                  {leadText(item.lagYears.estimate, name)}
                  <span className="small muted">
                    （調べた期間 {item.comparedYears.from}〜{item.comparedYears.to}年）
                  </span>
                </td>
                <td>{cell(country, year, item.otherIndicator)}</td>
                <td>{cell("JP", year + item.lagYears.estimate, item.japanIndicator)}</td>
              </tr>
            ))}
        </tbody>
      </table>
      {unclear.length > 0 && (
        <p className="small muted">
          {unclear.join("・")}は、動き方が違うなどの理由で、先行・遅れを確かめられませんでした。
        </p>
      )}
    </>
  );
}
