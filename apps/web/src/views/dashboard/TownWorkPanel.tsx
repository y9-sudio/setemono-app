import {
  exportFactor,
  residenceOf,
  townOverseasChange,
  unemploymentIn,
  type GameState,
  type SimulationContext,
} from "@toki/engine";
import { JOB_INDUSTRIES, JOB_INDUSTRY_LABELS_JA, type JobIndustry } from "@toki/schema";
import { cardPlaceName } from "../../game/homePlaces";
import { GameRuleBadge, KindBadge } from "./badges";
import { formatIndicator } from "./format";

/**
 * 街の失業率と、海外の動きが街と仕事に届く強さ（P21）。計算した値なので「ゲームの決まり」の札を付け、
 * もとの統計（国勢調査・産業連関表）は指標の表に出す。
 */

function signedPercent(value: number): string {
  return `${value > 0 ? "+" : ""}${formatIndicator(value, "%")}`;
}

export function TownWorkPanel({
  ctx,
  state,
  year,
}: {
  readonly ctx: SimulationContext;
  readonly state: GameState;
  readonly year: number;
}) {
  const { homePlace } = ctx.initial;
  const place = residenceOf(ctx, state.protagonist);
  const national = state.countries.JP.indicators["jp.unemployment_rate"];
  const change = townOverseasChange(ctx, homePlace, year);
  const reached = change.workers !== 0 || change.retail !== 0;
  const row = (key: string, label: string, industry?: JobIndustry) => {
    const rate = unemploymentIn(ctx, place, year, industry);
    return (
      <tr key={key}>
        <th>{label}</th>
        <td>
          {rate === undefined ? (
            "—"
          ) : (
            <>
              {formatIndicator(rate.value, "%")}{" "}
              {/* 統計から計算した値なので、もとが実績の年も「史実」とは書かない（ルール2） */}
              {rate.kind !== "fact" && <KindBadge kind={rate.kind} />}
            </>
          )}
        </td>
        <td>{exportFactor(ctx, place, year, industry).toFixed(2)}倍</td>
      </tr>
    );
  };
  return (
    <section className="panel">
      <h2>
        住む街の仕事（{year}年・{cardPlaceName(place)}）
      </h2>
      <table className="compare">
        <thead>
          <tr>
            <th />
            <th>
              失業率 <GameRuleBadge />
            </th>
            <th>
              輸出の増減が届く強さ <GameRuleBadge />
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>全国の平均</th>
            <td>
              {national === undefined ? (
                "—"
              ) : (
                <>
                  {formatIndicator(national.value, "%")} <KindBadge kind={national.kind} />
                </>
              )}
            </td>
            <td>1.00倍</td>
          </tr>
          {row("town", "街の全体")}
          {JOB_INDUSTRIES.map((industry) =>
            row(industry, `${JOB_INDUSTRY_LABELS_JA[industry]}で働く人`, industry),
          )}
        </tbody>
      </table>
      {reached ? (
        <p>
          海外の「もしも」が{cardPlaceName(homePlace)}に届いた分：工場で働く人{" "}
          {signedPercent(change.workers)}・小売の売り上げ {signedPercent(change.retail)}{" "}
          <KindBadge kind="counterfactual" />
        </p>
      ) : (
        <p className="small muted">
          業種ごとの失業率は、海外の「もしも」（改変世界モード）が届いた年だけ差がつきます。そのときは、この街の工場で働く人と小売の売り上げも動きます。
        </p>
      )}
      <p className="small muted">
        街の失業率は、国勢調査の失業率の全国との比から計算します。輸出の増減が届く強さは、2020年の産業連関表の「付加価値のうち輸出が生んだ割合」の、全産業の平均に対する倍率です。街の全体の強さは、第2次産業で働く人の割合で決まります。
      </p>
    </section>
  );
}
