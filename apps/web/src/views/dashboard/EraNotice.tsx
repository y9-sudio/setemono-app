import { schoolNamesIn, type ProtagonistState } from "@toki/engine";
import { MVP_LIMITS } from "@toki/schema";
import { isWartime } from "../../game/start";
import { GameRuleBadge } from "./badges";

/** 始まりの年より前の年に出す、選べない理由の説明（P11）。 */
export function LockedNotice({
  playFromYear,
  onYear,
}: {
  readonly playFromYear: number;
  readonly onYear: (year: number) => void;
}) {
  return (
    <section className="panel notice">
      <p>
        <strong>ここは、あなたが選び始める{playFromYear}年より前です。</strong> <GameRuleBadge />
      </p>
      <p className="small">
        進学と就職は、その時代に実際に進学した人の割合を確率にして決めました。結婚などは、回答しなかったときと同じ決まりで進めています。見ることはできますが、変えられません。
      </p>
      <button
        type="button"
        onClick={() => {
          onYear(playFromYear);
        }}
      >
        {playFromYear}年へ進む
      </button>
    </section>
  );
}

/** 戦争の時代・お金のデータがない時代・昔の学校の、ゲームでの扱いの説明（P11）。 */
export function EraNotice({
  protagonist,
  year,
}: {
  readonly protagonist: ProtagonistState;
  readonly year: number;
}) {
  const { age, stage } = protagonist;
  if (age === null) return null;
  const notes: { readonly id: string; readonly title: string; readonly text: string }[] = [];
  if (isWartime(year)) {
    notes.push({
      id: "war",
      title: "戦争の時代",
      text: "主人公の徴兵・戦死・空襲の被害は、ゲームでは省いています。実際には多くの人が命や暮らしを失いました。何があったかは「事実カード」で読めます。",
    });
  }
  if (year < MVP_LIMITS.moneyFromYear) {
    notes.push({
      id: "money",
      title: "お金はデータなし",
      text: `全国の物価・賃金・家計の統計がそろう${String(MVP_LIMITS.moneyFromYear)}年から計算します。${String(MVP_LIMITS.moneyFromYear)}年を貯金0円から始めます。`,
    });
  }
  const schools = schoolNamesIn(year);
  if (schools.oldSystem && (stage === "high_school" || stage === "university")) {
    notes.push({
      id: "school",
      title: "昔の学校",
      text: `この年の学校は、いまとは違う制度です。${stage === "high_school" ? schools.secondary : schools.higher}に通う年を、ゲームではいまの${stage === "high_school" ? "15〜17歳" : "18〜21歳"}の区切りに当てはめています。`,
    });
  }
  if (notes.length === 0) return null;
  return (
    <section className="panel notice">
      <dl>
        {notes.map((note) => (
          <div key={note.id}>
            <dt>{note.title}</dt>
            <dd className="small">{note.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
