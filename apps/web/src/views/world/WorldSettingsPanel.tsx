import {
  effectiveSpillover,
  OTHER_COUNTRIES,
  type OtherCountry,
  type OverseasStrength,
} from "@toki/engine";
import {
  InitialConditionsSchema,
  MACRO_INPUT_KEYS,
  MACRO_INPUT_LABELS_JA,
  MVP_LIMITS,
  OVERSEAS_STRENGTH_MAX,
  type BranchPoint,
  type EventCard,
  type InitialConditions,
  type InputEdit,
  type MacroInputKey,
  type ScenarioDefinition,
  type SpilloverRule,
  type SpilloverSetting,
  type WorldSettings,
} from "@toki/schema";
import { useState } from "react";
import { cardPlaceName } from "../../game/homePlaces";
import { MODE_LABELS_JA } from "../../game/session";
import { KindBadge } from "../dashboard/badges";

const SCENARIO_ORDER: readonly string[] = ["optimistic", "standard", "pessimistic"];

/**
 * 世界の設定（P7）：未来シナリオ、史実モード／改変世界モード、分岐点（強さのつまみ）、入力の自由な書き換え、
 * 架空波及シミュレーション（波及ルールの遅れと強さ、海外の景気が日本に届く強さ）。下書きを作り、「この設定で計算し直す」で反映する。
 */
export function WorldSettingsPanel({
  initial,
  scenarios,
  branchPoints,
  spilloverRules,
  cards,
  onApply,
}: {
  readonly initial: InitialConditions;
  readonly scenarios: readonly ScenarioDefinition[];
  readonly branchPoints: readonly BranchPoint[];
  readonly spilloverRules: readonly SpilloverRule[];
  readonly cards: ReadonlyMap<string, EventCard>;
  /** 反映する。計算できなかったときは理由を返す */
  readonly onApply: (initial: InitialConditions) => string | null;
}) {
  const [draft, setDraft] = useState<InitialConditions>(initial);
  const [base, setBase] = useState<InitialConditions>(initial);
  const [applyError, setApplyError] = useState<string | null>(null);
  if (base !== initial) {
    setBase(initial);
    setDraft(initial);
    setApplyError(null);
  }

  const world: WorldSettings = draft.world ?? {};
  const setWorld = (next: WorldSettings) => {
    const cleaned: WorldSettings = {
      ...(next.branchPoints !== undefined && next.branchPoints.length > 0
        ? { branchPoints: next.branchPoints }
        : {}),
      ...(next.inputEdits !== undefined && next.inputEdits.length > 0
        ? { inputEdits: next.inputEdits }
        : {}),
      ...(next.spillover !== undefined && next.spillover.length > 0
        ? { spillover: next.spillover }
        : {}),
      ...(next.overseasStrength !== undefined && Object.keys(next.overseasStrength).length > 0
        ? { overseasStrength: next.overseasStrength }
        : {}),
    };
    const { world: _old, ...rest } = draft;
    setDraft(Object.keys(cleaned).length === 0 ? rest : { ...rest, world: cleaned });
  };
  const counterfactual = draft.mode === "counterfactual";
  const checked = InitialConditionsSchema.safeParse(draft);
  const changed = JSON.stringify(draft) !== JSON.stringify(initial);

  return (
    <section className="panel world-settings">
      <h2>世界の設定</h2>
      <p className="small muted">
        変えると、生まれた年からすべての年を計算し直します（選択の履歴はそのまま。分岐した世界で選べなくなった選択があると、計算できないことがあります）。
      </p>

      <h3>未来シナリオ</h3>
      <div className="scenario-list">
        {[...scenarios]
          .sort((a, b) => SCENARIO_ORDER.indexOf(a.id) - SCENARIO_ORDER.indexOf(b.id))
          .map((scenario) => (
            <label key={scenario.id} className="scenario">
              <input
                type="radio"
                name="scenario"
                checked={draft.futureScenario === scenario.id}
                onChange={() => {
                  setDraft({ ...draft, futureScenario: scenario.id });
                }}
              />
              <span>
                <strong>{scenario.title}</strong> <KindBadge kind={scenario.kind} />
                <br />
                <span className="small">{scenario.summary}</span>
                <details className="small">
                  <summary>仮定</summary>
                  <ul>
                    {scenario.assumptions.map((text) => (
                      <li key={text}>{text}</li>
                    ))}
                  </ul>
                </details>
              </span>
            </label>
          ))}
      </div>

      <h3>モード</h3>
      <div className="options">
        {(["historical", "counterfactual"] as const).map((mode) => (
          <label key={mode}>
            <input
              type="radio"
              name="mode"
              checked={draft.mode === mode}
              onChange={() => {
                if (mode === "historical") {
                  // 分岐点と入力の書き換えだけを外し、架空波及の設定は残す
                  const { branchPoints: _b, inputEdits: _i, ...kept } = world;
                  const { world: _old, ...rest } = draft;
                  setDraft({
                    ...rest,
                    mode,
                    ...(Object.keys(kept).length === 0 ? {} : { world: kept }),
                  });
                } else {
                  setDraft({ ...draft, mode });
                }
              }}
            />
            {MODE_LABELS_JA[mode]}
          </label>
        ))}
      </div>
      <p className="small muted">
        史実モードでは、過去の国の指標は史実のままです。改変世界モードでは、分岐点を選ぶと、その年から先の日本・アメリカ・中国・韓国・ドイツの経済の指標が、マクロモデルで計算した差の分だけ史実から外れます（
        <KindBadge kind="counterfactual" />
        ）。
      </p>

      {counterfactual && (
        <>
          <h3>分岐点</h3>
          <ul className="branch-points">
            {branchPoints
              .toSorted((a, b) => a.year - b.year)
              .map((point) => {
                const selected = world.branchPoints?.find((b) => b.id === point.id);
                const card = cards.get(point.eventCardId);
                const others = (world.branchPoints ?? []).filter((b) => b.id !== point.id);
                return (
                  <li key={point.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={selected !== undefined}
                        onChange={(e) => {
                          setWorld({
                            ...world,
                            branchPoints: e.target.checked
                              ? [...others, { id: point.id, strength: 1 }]
                              : others,
                          });
                        }}
                      />
                      <strong>
                        {point.year}年：{point.title}
                      </strong>
                    </label>
                    <p className="small">{point.summary}</p>
                    {card !== undefined && (
                      <p className="small muted">
                        {point.changes.some((c) => c.kind === "repeat_shock")
                          ? "手本にした出来事："
                          : "もとの出来事："}
                        {card.title} <KindBadge kind={card.kind} />
                      </p>
                    )}
                    {selected !== undefined && (
                      <label className="small">
                        強さ {Math.round(selected.strength * 100)}%
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={10}
                          value={Math.round(selected.strength * 100)}
                          onChange={(e) => {
                            setWorld({
                              ...world,
                              branchPoints: [
                                ...others,
                                { id: point.id, strength: Number(e.target.value) / 100 },
                              ],
                            });
                          }}
                        />
                      </label>
                    )}
                  </li>
                );
              })}
          </ul>

          <h3>入力の書き換え</h3>
          <InputEditsEditor
            edits={world.inputEdits ?? []}
            startYear={Math.max(draft.startYear, MVP_LIMITS.startYear)}
            endYear={draft.endYear}
            onChange={(inputEdits) => {
              setWorld({ ...world, inputEdits });
            }}
          />
        </>
      )}

      <h3>架空波及シミュレーション</h3>
      <SpilloverEditor
        rules={spilloverRules}
        settings={world.spillover}
        onChange={(spillover) => {
          setWorld({ ...world, ...(spillover === undefined ? { spillover: [] } : { spillover }) });
        }}
      />

      <OverseasStrengthEditor
        strength={world.overseasStrength ?? {}}
        onChange={(overseasStrength) => {
          setWorld({ ...world, overseasStrength });
        }}
      />

      <div className="buttons">
        <button
          type="button"
          disabled={!checked.success || !changed}
          onClick={() => {
            setApplyError(onApply(draft));
          }}
        >
          この設定で計算し直す
        </button>
        <button
          type="button"
          disabled={!changed}
          onClick={() => {
            setDraft(initial);
            setApplyError(null);
          }}
        >
          元に戻す
        </button>
      </div>
      {!checked.success && (
        <ul className="small warn">
          {checked.error.issues.map((issue) => (
            <li key={`${issue.path.join(".")}-${issue.message}`}>{issue.message}</li>
          ))}
        </ul>
      )}
      {applyError !== null && <p className="small negative">計算できませんでした：{applyError}</p>}
    </section>
  );
}

/** 中国・韓国・ドイツの出来事が日本に届く強さ（P20）。1倍（輸出の割合どおり）に戻した国は設定から外す。 */
function OverseasStrengthEditor({
  strength,
  onChange,
}: {
  readonly strength: OverseasStrength;
  readonly onChange: (strength: OverseasStrength) => void;
}) {
  const update = (country: OtherCountry, value: number) => {
    const { [country]: _old, ...others } = strength;
    onChange(value === 1 ? others : { ...others, [country]: value });
  };
  return (
    <>
      <h4>海外の景気が日本に届く強さ</h4>
      <p className="small muted">
        中国・韓国・ドイツの出来事は、日本からの輸出を通して日本の需要に届きます。1倍は、財務省の貿易統計の輸出額の割合どおりです。部品の供給や金融など、輸出のほかの道もあると考えるなら強くしてみてください（ゲームの仮定）。改変世界モードで、海外の「もしも」を選んだときに効きます。
      </p>
      <ul className="branch-points">
        {OTHER_COUNTRIES.map((country) => {
          const value = strength[country] ?? 1;
          return (
            <li key={country}>
              <label className="small">
                {cardPlaceName(country)} {value.toFixed(1)}倍
                <input
                  type="range"
                  min={0}
                  max={OVERSEAS_STRENGTH_MAX * 10}
                  step={5}
                  value={Math.round(value * 10)}
                  onChange={(e) => {
                    update(country, Number(e.target.value) / 10);
                  }}
                />
              </label>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function InputEditsEditor({
  edits,
  startYear,
  endYear,
  onChange,
}: {
  readonly edits: readonly InputEdit[];
  readonly startYear: number;
  readonly endYear: number;
  readonly onChange: (edits: InputEdit[]) => void;
}) {
  const [input, setInput] = useState<MacroInputKey>("jp_policy_rate");
  const [kind, setKind] = useState<InputEdit["kind"]>("add");
  const [from, setFrom] = useState(1990);
  const [to, setTo] = useState(1995);
  const [value, setValue] = useState(1);
  const valid = from >= startYear + 2 && to <= endYear && from <= to && Number.isFinite(value);

  return (
    <>
      <p className="small muted">
        マクロモデルの入力（政策金利・円ドル相場・原油価格）を、期間を決めて書き換えます。「足す」はその値を足し、「その値にする」は期間の中をその値にします。
      </p>
      {edits.length > 0 && (
        <ul className="small">
          {edits.map((edit, index) => (
            <li key={`${edit.input}-${String(edit.from)}-${String(index)}`}>
              {edit.from}〜{edit.to}年：{MACRO_INPUT_LABELS_JA[edit.input]}を
              {edit.kind === "add" ? `${String(edit.value)} 足す` : `${String(edit.value)} にする`}{" "}
              <button
                type="button"
                className="link"
                onClick={() => {
                  onChange(edits.filter((_, i) => i !== index));
                }}
              >
                外す
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="form-grid">
        <label>
          入力
          <select
            value={input}
            onChange={(e) => {
              setInput(e.target.value as MacroInputKey);
            }}
          >
            {MACRO_INPUT_KEYS.map((key) => (
              <option key={key} value={key}>
                {MACRO_INPUT_LABELS_JA[key]}
              </option>
            ))}
          </select>
        </label>
        <label>
          書き換え方
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value === "set_level" ? "set_level" : "add");
            }}
          >
            <option value="add">足す</option>
            <option value="set_level">その値にする</option>
          </select>
        </label>
        <label>
          始めの年
          <input
            type="number"
            min={startYear + 2}
            max={endYear}
            value={from}
            onChange={(e) => {
              setFrom(Math.floor(Number(e.target.value)));
            }}
          />
        </label>
        <label>
          終わりの年
          <input
            type="number"
            min={startYear + 2}
            max={endYear}
            value={to}
            onChange={(e) => {
              setTo(Math.floor(Number(e.target.value)));
            }}
          />
        </label>
        <label>
          値
          <input
            type="number"
            step={0.25}
            value={value}
            onChange={(e) => {
              setValue(Number(e.target.value));
            }}
          />
        </label>
      </div>
      <button
        type="button"
        disabled={!valid}
        onClick={() => {
          onChange([...edits, { kind, input, from, to, value }]);
        }}
      >
        書き換えを足す
      </button>
    </>
  );
}

function SpilloverEditor({
  rules,
  settings,
  onChange,
}: {
  readonly rules: readonly SpilloverRule[];
  readonly settings: readonly SpilloverSetting[] | undefined;
  /** undefined：データの値に戻す */
  readonly onChange: (settings: SpilloverSetting[] | undefined) => void;
}) {
  const effective = effectiveSpillover(rules, settings);
  const toSettings = (): SpilloverSetting[] =>
    effective.map(({ rule, enabled, lagYears, strength }) => ({
      id: rule.id,
      enabled,
      lagYears,
      strength,
    }));
  const update = (id: string, patch: Partial<SpilloverSetting>) => {
    onChange(toSettings().map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  return (
    <>
      <p className="small muted">
        日本の実績より後の年に、アメリカの変化を「遅れ」年だけずらし、「強さ」の割合で日本に運びます（
        <KindBadge kind="scenario" />
        ）。既定は過去のデータで遅れを確かめられた（検証済みの）ルールだけを、推定した遅れと強さで使います。遅れが1年より短いルール（日本が先行）は運びません。
      </p>
      <table className="compare spillover-settings">
        <thead>
          <tr>
            <th>変化</th>
            <th>使う</th>
            <th>遅れ（年）</th>
            <th>強さ</th>
          </tr>
        </thead>
        <tbody>
          {effective.map(({ rule, enabled, lagYears, strength }) => (
            <tr key={rule.id}>
              <th>
                {rule.trend}{" "}
                <span className={`badge ${rule.verified ? "badge-fact" : "badge-nodata"}`}>
                  {rule.verified ? "検証済み" : "未検証"}
                </span>
                <br />
                <span className="small muted">
                  データ：遅れ {rule.lagYears.estimate}年（{rule.lagYears.min}〜{rule.lagYears.max}
                  ）、強さ {rule.strength}
                </span>
              </th>
              <td>
                <input
                  type="checkbox"
                  aria-label={`${rule.trend}を使う`}
                  checked={enabled}
                  onChange={(e) => {
                    update(rule.id, { enabled: e.target.checked });
                  }}
                />
              </td>
              <td>
                <input
                  type="number"
                  aria-label={`${rule.trend}の遅れ`}
                  min={-50}
                  max={50}
                  value={lagYears}
                  onChange={(e) => {
                    update(rule.id, {
                      lagYears: Math.max(-50, Math.min(50, Math.round(Number(e.target.value)))),
                    });
                  }}
                />
              </td>
              <td>
                <input
                  type="range"
                  aria-label={`${rule.trend}の強さ`}
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(strength * 100)}
                  onChange={(e) => {
                    update(rule.id, { strength: Number(e.target.value) / 100 });
                  }}
                />{" "}
                {Math.round(strength * 100)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        type="button"
        disabled={settings === undefined}
        onClick={() => {
          onChange(undefined);
        }}
      >
        波及をデータの値に戻す
      </button>
    </>
  );
}
