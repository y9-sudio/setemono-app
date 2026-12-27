import {
  mortalityTableOf,
  survivalComparison,
  type SimulationContext,
  type YearRecord,
} from "@toki/engine";
import { GameRuleBadge, KindBadge } from "../dashboard/badges";
import { yen } from "../dashboard/format";
import { lifetimeComparisons, milestones } from "./lifeSummary";

/** 物価の実績がある最後の年 */
const PRICE_BASE_YEAR = 2025;

/** 人生のまとめ（P10）：亡くなった年から先の年と、最後の年まで生きた人の最後の年に出す（P11）。街と世界は、このあとも最後の年まで見られる。 */
export function LifeSummaryPanel({
  ctx,
  records,
  year,
  placeName,
  onYear,
}: {
  readonly ctx: SimulationContext;
  readonly records: readonly YearRecord[];
  readonly year: number;
  readonly placeName: string;
  readonly onYear: (year: number) => void;
}) {
  const deathYear = records.at(-1)?.state.protagonist.deathYear ?? null;
  const living = deathYear === null;
  const last = living ? records.at(-1) : records.find((record) => record.year === deathYear);
  const current = records.find((record) => record.year === year);
  const finalYear = records.at(-1)?.year;
  if (last === undefined || current === undefined || finalYear === undefined) return null;
  const { protagonist } = last.state;
  const { birthYear } = protagonist;
  const age = last.year - birthYear;
  const survival = survivalComparison(mortalityTableOf(ctx), birthYear, age);
  const lived = milestones(records);
  // 未来の金額は物価が上がったあとの額なので、いまの物価に直した額も出す
  const cpiThen = last.state.countries.JP.indicators["jp.cpi"];
  const cpiBase = records.find((record) => record.year === PRICE_BASE_YEAR)?.state.countries.JP
    .indicators["jp.cpi"];
  const peak = records.reduce((best, record) =>
    record.state.region.deviation > best.state.region.deviation ? record : best,
  );

  return (
    <section className="panel life-summary">
      <h2>
        {living ? "ここまでの人生のまとめ" : "人生のまとめ"}（{birthYear}〜{last.year}年、{age}歳）
      </h2>
      <div className="options">
        <button
          type="button"
          disabled={year === last.year}
          onClick={() => {
            onYear(last.year);
          }}
        >
          最後の年（{last.year}年）
        </button>
        <button
          type="button"
          disabled={year === finalYear}
          onClick={() => {
            onYear(finalYear);
          }}
        >
          {finalYear}年の街を見る
        </button>
      </div>

      <h3>実際の多数派と比べる</h3>
      <table className="compare">
        <thead>
          <tr>
            <th>項目</th>
            <th>あなた</th>
            <th>多数派（統計）</th>
          </tr>
        </thead>
        <tbody>
          {!living && survival !== undefined && (
            <tr>
              <th>寿命</th>
              <td>{age}歳</td>
              <td>
                {birthYear}年生まれで65歳まで生きた人のうち、{age}歳を過ぎても生きる人は
                {survival.surviving.toFixed(0)}%
                {survival.medianAge !== null && `。半分の人は${String(survival.medianAge)}歳まで`}{" "}
                <KindBadge kind={survival.kind} />
              </td>
            </tr>
          )}
          {lifetimeComparisons(records).map((item) => (
            <tr key={item.metric}>
              <th>{item.metric}</th>
              <td>{item.protagonist}</td>
              <td>
                {item.majority} <KindBadge kind={item.kind} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>
        残したもの <GameRuleBadge />
      </h3>
      <dl className="facts">
        <dt>貯金</dt>
        <dd className={protagonist.savings < 0 ? "negative" : ""}>
          {yen(protagonist.savings)}（{last.year}年の金額）
          {last.year > PRICE_BASE_YEAR && cpiThen !== undefined && cpiBase !== undefined && (
            <>
              <br />
              {PRICE_BASE_YEAR}年の物価に直すと、約
              {yen(
                Math.round((protagonist.savings * cpiBase.value) / cpiThen.value / 10_000) * 10_000,
              )}{" "}
              <KindBadge kind={cpiThen.kind} />
            </>
          )}
        </dd>
        <dt>家族</dt>
        <dd>
          {protagonist.family.married ? "配偶者あり" : "独身"}
          {protagonist.family.childBirthYears.length > 0 &&
            `、子ども${String(protagonist.family.childBirthYears.length)}人`}
        </dd>
        <dt>街への影響</dt>
        <dd>
          {peak.state.region.deviation === 0 ? (
            `${placeName}は、史実（未来は推計）のままでした。`
          ) : (
            <>
              ずれ度は{peak.year}年の{peak.state.region.deviation.toFixed(1)}点が最大。
              {living ? "最後の" : "亡くなった"}
              {last.year}年は{last.state.region.deviation.toFixed(1)}点
              {year > last.year &&
                `、${String(year)}年は${current.state.region.deviation.toFixed(1)}点（少しずつ史実・推計に戻る）`}
            </>
          )}
        </dd>
      </dl>

      <h3>歩み</h3>
      <ol className="timeline">
        {lived.map((item) => (
          <li key={`${String(item.year)}-${item.text}`}>
            <button
              type="button"
              onClick={() => {
                onYear(item.year);
              }}
            >
              {item.year}年（{item.age}歳）
            </button>
            ：{item.text}
          </li>
        ))}
      </ol>
    </section>
  );
}
