import {
  BUSINESS_LABELS_JA,
  canTakeTownAction,
  INFLUENCE_PARAMS,
  influenceLimitsOf,
  livesInTown,
  nextBusinessMove,
  officeText,
  POSITION_LABELS_JA,
  quoteBusinessMove,
  strengthFor,
  TOWN_ACTION_LABELS_JA,
  yearlyPush,
  type GameState,
  type Role,
  type SimulationContext,
  type YearRecord,
} from "@toki/engine";
import {
  INFLUENCE_TARGET_LABELS_JA,
  TOWN_ACTIONS,
  type BusinessMove,
  type InfluenceLimits,
  type TownAction,
  type TurnChoice,
} from "@toki/schema";
import { useState } from "react";
import { GameRuleBadge, KindBadge } from "../dashboard/badges";
import { yen } from "../dashboard/format";

/**
 * 街への影響（D8）。立場に応じた働きかけを選び、史実からのずれを見る。
 * 上限は周りの市の実際の差（データ）、効き方と立場の力はゲームの決まり（ルール2：分けて示す）。
 */

const ROLE_LABELS: Readonly<Record<Role, string>> = {
  ...POSITION_LABELS_JA,
  ...BUSINESS_LABELS_JA,
};

const MOVE_LABELS: Readonly<Record<BusinessMove, string>> = {
  open_shop: "店を開く（商店主になる）",
  expand: "店を増やす（経営者になる）",
  develop: "開発業を始める（開発業者になる）",
  close: "商売をやめる",
};

function signed(value: number, digits: number): string {
  if (value === 0) return "0";
  const sign = value > 0 ? "+" : "−";
  const smallest = 1 / 10 ** digits;
  // ごく小さいずれを「0」と書くと、働きかけが効いていないように見える
  if (Math.abs(value) < smallest) return `${sign}${String(smallest)}未満`;
  return `${sign}${Math.abs(value).toFixed(digits)}`;
}

/** 「人口・世帯数 ↑ ／ 地価 ↓」のような、効く向きの短い表示。 */
function effectText(action: TownAction): string {
  if (action === "none") return "";
  const { effects } = INFLUENCE_PARAMS.actions[action];
  return Object.entries(effects)
    .map(
      ([target, weight]) =>
        `${INFLUENCE_TARGET_LABELS_JA[target as keyof typeof effects]}${weight > 0 ? "↑" : "↓"}`,
    )
    .join(" ");
}

function DeviationTable({
  limits,
  state,
}: {
  readonly limits: InfluenceLimits;
  readonly state: GameState;
}) {
  return (
    <table className="compare influence-table">
      <thead>
        <tr>
          <th>指標</th>
          <th>いまのずれ</th>
          <th>動かせる上限</th>
        </tr>
      </thead>
      <tbody>
        {limits.limits.map((limit) => {
          const offset = state.region.offsets[limit.target];
          const unit = limit.unit === "%" ? "%" : "ポイント";
          return (
            <tr key={limit.target}>
              <th>{INFLUENCE_TARGET_LABELS_JA[limit.target]}</th>
              <td>
                {signed(offset, 2)}
                {unit}
                <meter min={0} max={limit.cumulative} value={Math.abs(offset)} />
              </td>
              <td className="small">
                ±{limit.cumulative}
                {unit}（1年に {limit.annual}
                {unit}まで）
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function InfluencePanel({
  ctx,
  start,
  record,
  records,
  choice,
  placeName,
  onAction,
  onBusiness,
}: {
  readonly ctx: SimulationContext;
  /** その年の初めの状態（前の年を終えた状態） */
  readonly start: GameState;
  readonly record: YearRecord;
  readonly records: readonly YearRecord[];
  readonly choice: TurnChoice | undefined;
  readonly placeName: string;
  /** undefined は、その年の選び直しを取り消す */
  readonly onAction: (action: TownAction | undefined) => void;
  /** できなければ理由を返す */
  readonly onBusiness: (move: BusinessMove | undefined) => string | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const { year, state } = record;
  const limits = influenceLimitsOf(ctx);
  if (limits === undefined) {
    return <p className="panel small muted">この街には、動かせる範囲のデータがありません。</p>;
  }
  const before = start.protagonist;
  const now = state.protagonist;
  const place = ctx.initial.homePlace;
  const canAct = record.log.allocation !== null;
  const roles: Role[] = [
    before.position,
    ...(before.business === null ? [] : [before.business.type]),
  ];
  // その年の配分・能力で、翌年の街をどれだけ動かすか
  const actor = { ...before, allocation: now.allocation, abilities: now.abilities };

  const move = nextBusinessMove(now.stage === "unemployed" ? null : before.business);
  const quotes = [
    ...(move === null ? [] : [quoteBusinessMove(ctx, start, year, move, now.stage)]),
    ...(before.business === null || now.stage === "unemployed"
      ? []
      : [quoteBusinessMove(ctx, start, year, "close", now.stage)]),
  ];
  const busy = choice?.housePurchase !== undefined || choice?.jobApplication !== undefined;
  const chooseBusiness = (next: BusinessMove | undefined) => {
    setError(onBusiness(next));
  };
  const peak = records.reduce(
    (best, item) => (item.state.region.deviation > best.state.region.deviation ? item : best),
    record,
  );

  return (
    <>
      <section className="panel">
        <h2>{year}年の街のずれ</h2>
        <p>
          史実からのずれ度 <strong>{state.region.deviation.toFixed(1)}</strong> 点
          <span className="small muted">
            （0＝史実・推計のまま、100＝どの指標も上限いっぱい
            {peak.state.region.deviation > 0 &&
              `。一番大きいのは${String(peak.year)}年の${peak.state.region.deviation.toFixed(1)}点`}
            ）
          </span>
        </p>
        <DeviationTable limits={limits} state={state} />
        <p className="small muted">
          上限は、{limits.cities.map((city) => city.name).join("・")}
          の伸び方の実際の差 <KindBadge kind="fact" />
          から計算しています。過去の年の値は「改変世界」、未来の年の値は「シナリオ」の札に変わります。世界・日本の値は変わりません。
        </p>
      </section>

      <section className="panel">
        <h2>
          街への働きかけ <GameRuleBadge />
        </h2>
        {!canAct ? (
          <p className="small muted">
            {now.stage === "deceased"
              ? `主人公は${String(now.deathYear)}年に亡くなったので、もう働きかけられません。ずれは少しずつ史実・推計に戻ります。`
              : "働きかけられるのは15歳からです。"}
          </p>
        ) : (
          <>
            <p className="small">
              いまの立場：{roles.map((role) => officeText(ROLE_LABELS[role], place)).join("・")}
              。選んだ働きかけは毎年続き、街には翌年に表れます。
            </p>
            {!livesInTown(before, place) && (
              <p className="small warn">
                {placeName}の外に住んでいるので、地域の立場では働きかけられません。
              </p>
            )}
            <ul className="town-actions">
              {TOWN_ACTIONS.map((action) => {
                const label = TOWN_ACTION_LABELS_JA[action];
                const allowed = canTakeTownAction(before, action, place);
                const selected = now.townAction === action;
                const push = yearlyPush(actor, action, limits);
                const strength = strengthFor(actor, action, place);
                return (
                  <li key={action}>
                    <button
                      type="button"
                      className={selected ? "selected" : ""}
                      aria-pressed={selected}
                      disabled={!allowed}
                      onClick={() => {
                        if (!selected) onAction(action);
                      }}
                    >
                      {label.title}
                    </button>
                    <span className="small">
                      {label.description}{" "}
                      {action !== "none" && <span className="muted">（{effectText(action)}）</span>}
                      {action !== "none" && allowed && strength !== null && (
                        <>
                          <br />
                          <span className="influence">
                            {officeText(ROLE_LABELS[strength.role], place)}として1年で{" "}
                            {limits.limits
                              .filter((limit) => push[limit.target] !== 0)
                              .map(
                                (limit) =>
                                  `${INFLUENCE_TARGET_LABELS_JA[limit.target]} ${signed(push[limit.target], 3)}${limit.unit}`,
                              )
                              .join("、") || "変化なし（地域への関わりか仕事に、時間と体力が要る）"}
                          </span>
                        </>
                      )}
                      {!allowed && action !== "none" && (
                        <>
                          <br />
                          <span className="muted">
                            できる立場：
                            {INFLUENCE_PARAMS.actions[action].roles
                              .map((role) => officeText(ROLE_LABELS[role], place))
                              .join("・")}
                          </span>
                        </>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
            {choice?.townAction !== undefined && (
              <button
                type="button"
                onClick={() => {
                  onAction(undefined);
                }}
              >
                この年の選び直しを取り消す
              </button>
            )}
          </>
        )}
      </section>

      {canAct && (
        <section className="panel">
          <h2>
            商売 <GameRuleBadge />
          </h2>
          <p className="small">
            {now.business === null
              ? "いまは商売をしていません。"
              : `${String(now.business.since)}年から${BUSINESS_LABELS_JA[now.business.type]}です。`}
            貯金（年の初め）は{yen(before.savings)}、仕事の力は{Math.round(before.abilities.work)}
            点。
          </p>
          {choice?.businessMove !== undefined ? (
            <p>
              この年に「{MOVE_LABELS[choice.businessMove]}」を選んでいます。{" "}
              <button
                type="button"
                onClick={() => {
                  chooseBusiness(undefined);
                }}
              >
                取り消す
              </button>
            </p>
          ) : (
            <ul className="town-actions">
              {quotes.map((quote) => (
                <li key={quote.move}>
                  <button
                    type="button"
                    disabled={busy || quote.problems.length > 0}
                    onClick={() => {
                      chooseBusiness(quote.move);
                    }}
                  >
                    {MOVE_LABELS[quote.move]}
                  </button>
                  <span className="small">
                    {quote.move !== "close" && (
                      <>
                        費用 {quote.cost === null ? "計算できない" : yen(quote.cost)}、仕事の力
                        {quote.minWork}点から
                      </>
                    )}
                    {quote.problems.length > 0 && (
                      <span className="warn"> {quote.problems.join("、")}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {busy && (
            <p className="small warn">住宅購入や就職の応募をした年には、商売の動きは選べません。</p>
          )}
          {error !== null && <p className="small negative">{error}</p>}
          <p className="small muted">
            商売の収入は統計のデータがまだないので、統計の平均の年収のままです。
          </p>
        </section>
      )}
    </>
  );
}
