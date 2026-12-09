import {
  hiringProbability,
  jobPayFactor,
  openingsRatioAt,
  type GameState,
  type JobApplicationResult,
  type SimulationContext,
} from "@toki/engine";
import {
  EMPLOYMENT_TYPE_LABELS_JA,
  EMPLOYMENT_TYPES,
  FIRM_SIZE_LABELS_JA,
  FIRM_SIZES,
  type JobApplication,
} from "@toki/schema";
import { GameRuleBadge, KindBadge } from "../dashboard/badges";

/**
 * 就職のズームイン（P5）。企業規模と雇用形態を選んで応募する。年収の差は賃金構造基本統計調査（2025年）、
 * 採用のしやすさはその年の有効求人倍率と仕事の力で決まる（確率の式はゲームの決まり）。
 */

function ratioText(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function JobPanel({
  ctx,
  state,
  year,
  chosen,
  result,
  canChoose,
  onApply,
  onCancel,
}: {
  readonly ctx: SimulationContext;
  /** その年の初めの状態 */
  readonly state: GameState;
  readonly year: number;
  readonly chosen: JobApplication | undefined;
  /** その年の応募の結果（応募した年だけ） */
  readonly result: JobApplicationResult | null;
  readonly canChoose: boolean;
  readonly onApply: (application: JobApplication) => void;
  readonly onCancel: () => void;
}) {
  const p = state.protagonist;
  const age = year - p.birthYear;
  const openings = openingsRatioAt(ctx, year);
  const skill = p.abilities.work;

  return (
    <section className="panel zoom">
      <h2>仕事を探す（ズームイン：{year}年）</h2>
      <p className="small">
        いまの勤め先：
        {p.job === null
          ? "統計の平均の働き方（応募していない・失業した後）"
          : `${FIRM_SIZE_LABELS_JA[p.job.firmSize]}・${EMPLOYMENT_TYPE_LABELS_JA[p.job.employment]}（${p.job.since}年から）`}
      </p>
      {openings === undefined ? (
        <p className="warn small">この年の有効求人倍率のデータがないので、応募できません。</p>
      ) : (
        <p className="small">
          {year}年の有効求人倍率：{openings.value.toFixed(2)}倍 <KindBadge kind={openings.kind} />
          （求職者1人あたりの求人の数。多いほど採用されやすい）
        </p>
      )}
      {result !== null && (
        <p className={result.hired ? "positive" : "negative"}>
          応募の結果：{FIRM_SIZE_LABELS_JA[result.application.firmSize]}・
          {EMPLOYMENT_TYPE_LABELS_JA[result.application.employment]}に
          {result.hired ? "採用された" : "採用されなかった"}
          {result.probability !== null && `（採用の確率 ${ratioText(result.probability)}）`}
        </p>
      )}
      <table className="compare">
        <thead>
          <tr>
            <th>応募先</th>
            <th>{age}歳の年収（全体の平均を1として）</th>
            <th>
              採用の確率 <GameRuleBadge />
            </th>
            <th />
          </tr>
        </thead>
        <tbody>
          {EMPLOYMENT_TYPES.flatMap((employment) =>
            FIRM_SIZES.map((firmSize) => {
              const application: JobApplication = { firmSize, employment };
              const factor = jobPayFactor(ctx, application, age);
              const probability =
                openings === undefined
                  ? undefined
                  : hiringProbability(application, openings.value, skill);
              const isChosen = chosen?.firmSize === firmSize && chosen.employment === employment;
              return (
                <tr key={`${employment}-${firmSize}`} className={isChosen ? "selected" : ""}>
                  <th>
                    {FIRM_SIZE_LABELS_JA[firmSize]}・{EMPLOYMENT_TYPE_LABELS_JA[employment]}
                  </th>
                  <td>
                    {factor === undefined
                      ? "—"
                      : `毎月の給与 ${factor.scheduled.toFixed(2)}倍・賞与 ${factor.bonus.toFixed(2)}倍`}
                  </td>
                  <td>{probability === undefined ? "—" : ratioText(probability)}</td>
                  <td>
                    <button
                      type="button"
                      disabled={!canChoose || probability === undefined || factor === undefined}
                      onClick={() => {
                        onApply(application);
                      }}
                    >
                      {isChosen ? "応募中" : "応募する"}
                    </button>
                  </td>
                </tr>
              );
            }),
          )}
        </tbody>
      </table>
      {chosen !== undefined && (
        <button type="button" onClick={onCancel}>
          応募を取り消す
        </button>
      )}
      <p className="small muted">
        年収の倍率は賃金構造基本統計調査（2025年）の年齢階級ごとの値（全期間で同じとする）。採用されると、その年の給与から新しい勤め先の倍率を使います。失業中の年に採用されても、その年は失業中のままです。
      </p>
    </section>
  );
}
