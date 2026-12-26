import type { SaveSlot } from "@toki/schema";
import { useState } from "react";
import { describeSession } from "../../game/session";

/**
 * セーブ（P7。IndexedDB）。セーブは「初期条件＋シード＋選択の履歴」で、読み込むと計算し直す。
 * 「ここで分岐」は、いまのゲームをセーブしてから、表示している年から先を変えられる分岐のセーブを作り、それを遊ぶ。
 */
export function SavesPanel({
  slots,
  currentSlotId,
  year,
  available,
  status,
  compatibility,
  onSave,
  onSaveAs,
  onBranch,
  onLoad,
  onDelete,
  onCompare,
}: {
  readonly slots: readonly SaveSlot[];
  readonly currentSlotId: string | null;
  readonly year: number;
  readonly available: boolean;
  /** 直前の操作の結果・エラー */
  readonly status: string | null;
  readonly compatibility: (slot: SaveSlot) => string | null;
  readonly onSave: () => void;
  readonly onSaveAs: (name: string) => void;
  readonly onBranch: (name: string) => void;
  readonly onLoad: (slot: SaveSlot) => void;
  readonly onDelete: (slot: SaveSlot) => void;
  readonly onCompare: (slot: SaveSlot) => void;
}) {
  const current = slots.find((slot) => slot.id === currentSlotId);
  const [name, setName] = useState("");
  const byId = new Map(slots.map((slot) => [slot.id, slot]));
  const defaultName = `${String(year)}年のセーブ`;

  if (!available) {
    return (
      <section className="panel">
        <h2>セーブ</h2>
        <p className="small muted">
          この環境ではセーブを使えません（ブラウザの IndexedDB が必要です）。
        </p>
      </section>
    );
  }

  return (
    <section className="panel">
      <h2>セーブ</h2>
      <p className="small muted">
        セーブは「初期条件・シード・選択の履歴」だけを、このブラウザ（IndexedDB）に残します。読み込むと、すべての年を計算し直します。
      </p>
      <p className="small">
        いまのゲーム：{current === undefined ? "まだセーブしていません" : `「${current.name}」`}
      </p>
      <div className="form-grid">
        <label>
          名前
          <input
            type="text"
            maxLength={80}
            placeholder={defaultName}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
            }}
          />
        </label>
      </div>
      <div className="buttons">
        <button type="button" disabled={current === undefined} onClick={onSave}>
          上書きセーブ
        </button>
        <button
          type="button"
          onClick={() => {
            onSaveAs(name.trim() === "" ? defaultName : name.trim());
            setName("");
          }}
        >
          新しくセーブ
        </button>
        <button
          type="button"
          onClick={() => {
            onBranch(name.trim() === "" ? `${String(year)}年からの分岐` : name.trim());
            setName("");
          }}
        >
          ここ（{year}年）で分岐
        </button>
      </div>
      <p className="small muted">
        「ここで分岐」：いまのゲームをセーブしてから、{year}
        年より前の選択はそのまま、{year}
        年から先は資源の配分だけを残した分岐を作り、そちらを遊びます。分岐の側で選択や世界の設定を変えてから「上書きセーブ」し、「比較」で並べてください。
      </p>
      {status !== null && <p className="small">{status}</p>}

      <h3>セーブの一覧</h3>
      {slots.length === 0 ? (
        <p className="small muted">まだセーブがありません。</p>
      ) : (
        <ul className="save-list">
          {slots.map((slot) => {
            const problem = compatibility(slot);
            const parent = slot.parentId === undefined ? undefined : byId.get(slot.parentId);
            return (
              <li key={slot.id} className={slot.id === currentSlotId ? "selected" : ""}>
                <strong>{slot.name}</strong>
                <span className="small muted">
                  {" "}
                  {new Date(slot.savedAt).toLocaleString("ja-JP")}
                </span>
                <br />
                <span className="small">{describeSession(slot.save.initial)}</span>
                {slot.branchYear !== undefined && (
                  <span className="small">
                    ・{parent === undefined ? "（もとのセーブは削除済み）" : `「${parent.name}」`}
                    から
                    {slot.branchYear}年で分岐
                  </span>
                )}
                {problem !== null && <p className="small warn">{problem}。読み込めません。</p>}
                <div className="buttons">
                  <button
                    type="button"
                    disabled={problem !== null}
                    onClick={() => {
                      onLoad(slot);
                    }}
                  >
                    読み込む
                  </button>
                  <button
                    type="button"
                    disabled={problem !== null}
                    onClick={() => {
                      onCompare(slot);
                    }}
                  >
                    比較
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(slot);
                    }}
                  >
                    削除
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
