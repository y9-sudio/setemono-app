import type { MoneyItem } from "@toki/engine";
import { DATA_KIND_LABELS_JA, type DataKind } from "@toki/schema";
import { yen } from "./format";

/** データの種類の札（ルール2：史実・シナリオなどを画面で区別する）。 */
export function KindBadge({ kind }: { readonly kind: DataKind }) {
  return <span className={`badge badge-${kind}`}>{DATA_KIND_LABELS_JA[kind]}</span>;
}

/** 「ゲームの決まり」の札（出典のない設定値で決まる値）。 */
export function GameRuleBadge() {
  return <span className="badge badge-game">ゲームの決まり</span>;
}

/** 金額の項目を、状態（計算できた・制度データなし・かからない）とあわせて表示する。 */
export function MoneyCell({
  item,
  sign = "",
}: {
  readonly item: MoneyItem;
  readonly sign?: string;
}) {
  if (item.status === "not_applicable") return <span className="muted">—</span>;
  if (item.status === "no_data") {
    return (
      <span
        className="badge badge-nodata"
        title={`足りないデータ：${(item.basis ?? []).join("、")}`}
      >
        制度データなし
      </span>
    );
  }
  return (
    <span title={(item.basis ?? []).join("、")}>
      {sign}
      {yen(item.amount)} {item.kind !== undefined && <KindBadge kind={item.kind} />}
    </span>
  );
}
