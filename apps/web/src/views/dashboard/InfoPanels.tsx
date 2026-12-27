import { INFLUENCE_RULE_EXPLANATIONS, LIFE_RULE_EXPLANATIONS } from "@toki/engine";
import type { SourceRecord } from "@toki/schema";

/** ゲームの決まり（出典のない設定値。2026-12-06 承認：事実とは別に表示する）。 */
export function RulesPanel() {
  return (
    <section className="panel">
      <h2>ゲームの決まり</h2>
      <p className="small muted">
        次のことは統計の事実ではなく、ゲームの設定です。お金の数字（賃金・税・社会保険料・物価）は出典つきの統計と制度から計算しています。
      </p>
      <dl className="rules">
        {[...LIFE_RULE_EXPLANATIONS, ...INFLUENCE_RULE_EXPLANATIONS].map((rule) => (
          <div key={rule.label}>
            <dt>{rule.label}</dt>
            <dd>{rule.reason}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** データの出典とクレジット（ルール7：表示義務のあるものはゲーム内に出す）。 */
export function CreditsPanel({ sources }: { readonly sources: readonly SourceRecord[] }) {
  const credited = sources.filter((source) => source.license.attributionRequired);
  return (
    <section className="panel">
      <h2>データの出典</h2>
      <ul className="credits small">
        {credited.map((source) => (
          <li key={source.id}>
            {source.license.attribution ?? `${source.publisher}「${source.title}」`}
            {source.license.modificationNotice !== undefined &&
              `（${source.license.modificationNotice}）`}
          </li>
        ))}
      </ul>
    </section>
  );
}
