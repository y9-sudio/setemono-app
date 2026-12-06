import {
  ALLOCATION_TOTAL,
  LIFE_CATEGORIES,
  LIFE_CATEGORY_LABELS_JA,
  RESOURCES,
  RESOURCE_LABELS_JA,
  type Allocation,
  type LifeCategory,
  type Resource,
} from "@toki/schema";
import { useState } from "react";
import { isCompleteAllocation, sharesTotal } from "../../game/choices";

/** 年ターンの資源配分（時間・お金・体力を7分類に、整数のパーセントで配る。合計100）。 */
export function AllocationEditor({
  allocation,
  isPlayerChoice,
  onApply,
  onReset,
}: {
  readonly allocation: Allocation;
  readonly isPlayerChoice: boolean;
  readonly onApply: (allocation: Allocation) => void;
  readonly onReset: () => void;
}) {
  const [draft, setDraft] = useState<Allocation>(allocation);
  const [base, setBase] = useState<Allocation>(allocation);
  if (base !== allocation) {
    // 表示する年や計算結果が変わったら、下書きをその年の配分にそろえる
    setBase(allocation);
    setDraft(allocation);
  }

  const change = (resource: Resource, category: LifeCategory, value: number) => {
    const share = Math.max(0, Math.min(ALLOCATION_TOTAL, Math.round(value)));
    setDraft({ ...draft, [resource]: { ...draft[resource], [category]: share } });
  };
  const complete = isCompleteAllocation(draft);

  return (
    <section className="panel">
      <h2>
        資源の配分{" "}
        <span className="small muted">
          {isPlayerChoice ? "（あなたの配分）" : "（既定の配分）"}
        </span>
      </h2>
      <table className="allocation">
        <thead>
          <tr>
            <th />
            {LIFE_CATEGORIES.map((category) => (
              <th key={category}>{LIFE_CATEGORY_LABELS_JA[category]}</th>
            ))}
            <th>合計</th>
          </tr>
        </thead>
        <tbody>
          {RESOURCES.map((resource) => {
            const total = sharesTotal(draft[resource]);
            return (
              <tr key={resource}>
                <th>{RESOURCE_LABELS_JA[resource]}</th>
                {LIFE_CATEGORIES.map((category) => (
                  <td key={category}>
                    <input
                      type="number"
                      min={0}
                      max={ALLOCATION_TOTAL}
                      step={5}
                      value={draft[resource][category]}
                      aria-label={`${RESOURCE_LABELS_JA[resource]}・${LIFE_CATEGORY_LABELS_JA[category]}`}
                      onChange={(e) => {
                        change(resource, category, Number(e.target.value));
                      }}
                    />
                  </td>
                ))}
                <td className={total === ALLOCATION_TOTAL ? "" : "negative"}>{total}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="actions">
        <button
          type="button"
          disabled={!complete}
          onClick={() => {
            onApply(draft);
          }}
        >
          この配分にする
        </button>
        <button type="button" onClick={onReset} disabled={!isPlayerChoice}>
          既定の配分に戻す
        </button>
        {!complete && (
          <span className="small negative">各資源の合計を{ALLOCATION_TOTAL}にしてください</span>
        )}
      </div>
    </section>
  );
}
