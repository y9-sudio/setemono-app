import {
  BUSINESS_LABELS_JA,
  educationLabelFor,
  HOUSING_LABELS_JA,
  householdSize,
  officeText,
  POSITION_LABELS_JA,
  stageLabelIn,
  type ProtagonistState,
} from "@toki/engine";
import {
  EMPLOYMENT_TYPE_LABELS_JA,
  FIRM_SIZE_LABELS_JA,
  JOB_INDUSTRY_LABELS_JA,
  MVP_LIMITS,
} from "@toki/schema";
import { GameRuleBadge } from "./badges";
import { yen } from "./format";

const ABILITY_LABELS = {
  health: "健康",
  study: "学力",
  work: "仕事の力",
  influence: "地域での影響力",
} as const;

/** 主人公の状態（年齢・段階・家族・立場・能力・貯金）。 */
export function StatusPanel({
  protagonist,
  year,
  homePlace,
}: {
  readonly protagonist: ProtagonistState;
  readonly year: number;
  /** 舞台の市町（町なら、市長を町長と書く） */
  readonly homePlace: string;
}) {
  const p = protagonist;
  if (p.deathYear !== null && p.age === null) {
    return (
      <p className="panel">
        主人公は{p.deathYear}年に亡くなりました。街と世界は、このあとも続きます。
      </p>
    );
  }
  if (p.age === null) return <p>まだ生まれていません。</p>;
  const children = p.family.childBirthYears.length;
  const noMoneyData = year < MVP_LIMITS.moneyFromYear;
  return (
    <section className="panel">
      <h2>
        {year}年 ・ {p.age}歳 ・ {stageLabelIn(p.stage, year)}
      </h2>
      <dl className="facts">
        <dt>学歴</dt>
        <dd>{educationLabelFor(p.education, p.birthYear)}</dd>
        <dt>住まい</dt>
        <dd>{HOUSING_LABELS_JA[p.housing]}</dd>
        <dt>家族</dt>
        <dd>
          {p.family.married ? `配偶者あり（${p.family.marriedYear ?? ""}年に結婚）` : "独身"}
          {children > 0 && `、子ども${children}人`}（世帯 {householdSize(p.family, year)}人）
        </dd>
        <dt>立場</dt>
        <dd>
          {officeText(POSITION_LABELS_JA[p.position], homePlace)}
          {p.business !== null &&
            `・${BUSINESS_LABELS_JA[p.business.type]}（${String(p.business.since)}年から）`}
        </dd>
        <dt>貯金</dt>
        <dd className={p.savings < 0 ? "negative" : ""}>
          {noMoneyData ? <span className="badge badge-nodata">データなし</span> : yen(p.savings)}
        </dd>
        <dt>住宅資金</dt>
        <dd>
          {noMoneyData ? (
            <span className="badge badge-nodata">データなし</span>
          ) : (
            yen(p.housingFund)
          )}
        </dd>
        <dt>勤め先</dt>
        <dd>
          {p.job === null
            ? "統計の平均の働き方"
            : `${p.job.industry === undefined ? "" : `${JOB_INDUSTRY_LABELS_JA[p.job.industry]}・`}${FIRM_SIZE_LABELS_JA[p.job.firmSize]}・${EMPLOYMENT_TYPE_LABELS_JA[p.job.employment]}`}
        </dd>
        {p.home !== null && (
          <>
            <dt>持ち家</dt>
            <dd>
              {p.home.purchaseYear}年に{p.home.price.placeName}で{yen(p.home.price.total)}で購入
            </dd>
            <dt>ローンの残高</dt>
            <dd>{p.loan === null ? "返し終わった" : yen(p.loan.balance)}</dd>
          </>
        )}
      </dl>
      <h3>
        能力 <GameRuleBadge />
      </h3>
      <ul className="abilities">
        {(Object.keys(ABILITY_LABELS) as (keyof typeof ABILITY_LABELS)[]).map((key) => (
          <li key={key}>
            <span>{ABILITY_LABELS[key]}</span>
            <meter min={0} max={100} value={p.abilities[key]} />
            <span>{Math.round(p.abilities[key])}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
