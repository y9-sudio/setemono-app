import {
  BUSINESS_LABELS_JA,
  educationLabelFor,
  LIFE_EVENT_IDS,
  officeText,
  POSITION_LABELS_JA,
  schoolNamesIn,
  type MajorityComparison,
  type ProtagonistState,
  type YearRecord,
} from "@toki/engine";
import type { DataKind } from "@toki/schema";
import { yen } from "../dashboard/format";

/** 人生のまとめ（P10）。計算し終えた記録から、節目と多数派との比較を拾うだけで、新しい計算の決まりは持たない。 */

export interface Milestone {
  readonly year: number;
  readonly age: number;
  readonly text: string;
}

function changes(before: ProtagonistState | undefined, now: ProtagonistState): string[] {
  const out: string[] = [];
  if (before?.stage !== now.stage) {
    if (now.stage === "university" && now.age !== null) {
      out.push(`${schoolNamesIn(now.birthYear + now.age).higher}に入る`);
    }
    if (now.stage === "working" && before?.stage === "unemployed") out.push("仕事に戻る");
    else if (now.stage === "working")
      out.push(`働き始める（${educationLabelFor(now.education, now.birthYear)}）`);
    if (now.stage === "unemployed") out.push("仕事を失う");
    if (now.stage === "retired") out.push("引退する");
  }
  if (now.family.married && before?.family.married !== true) out.push("結婚する");
  const children = now.family.childBirthYears.length;
  if (children > (before?.family.childBirthYears.length ?? 0)) {
    out.push(`${String(children)}人目の子どもが生まれる`);
  }
  if (now.home !== null && (before?.home ?? null) === null) {
    out.push(`${now.home.price.placeName}に家を買う（${yen(now.home.price.total)}）`);
  }
  if (now.loan === null && (before?.loan ?? null) !== null) out.push("住宅ローンを返し終わる");
  if (before !== undefined && before.position !== now.position) {
    out.push(
      now.position === "resident"
        ? `${POSITION_LABELS_JA[before.position]}をやめる`
        : `${POSITION_LABELS_JA[now.position]}になる`,
    );
  }
  const business = now.business?.type ?? null;
  const previous = before?.business?.type ?? null;
  if (business !== previous) {
    out.push(business === null ? "商売をやめる" : `${BUSINESS_LABELS_JA[business]}になる`);
  }
  return out;
}

/** 生きている間の節目（年の順）。 */
export function milestones(records: readonly YearRecord[]): Milestone[] {
  const out: Milestone[] = [];
  let before: ProtagonistState | undefined;
  for (const record of records) {
    const now = record.state.protagonist;
    if (now.age !== null) {
      const texts = changes(before, now).map((text) => officeText(text, record.state.region.place));
      if (record.log.events.some((event) => event.id === LIFE_EVENT_IDS.illness)) {
        texts.push("病気をする");
      }
      for (const text of texts) out.push({ year: record.year, age: now.age, text });
    }
    before = now;
  }
  return out;
}

const KIND_ORDER: readonly DataKind[] = [
  "fact",
  "projection",
  "extrapolation",
  "scenario",
  "counterfactual",
];

/** いくつかの値をまとめたときの種類：史実から一番遠いもの（ルール2）。 */
function farthest(kinds: readonly DataKind[]): DataKind {
  return kinds.reduce<DataKind>(
    (worst, kind) => (KIND_ORDER.indexOf(kind) > KIND_ORDER.indexOf(worst) ? kind : worst),
    "fact",
  );
}

export interface LifetimeComparison {
  readonly metric: string;
  readonly protagonist: string;
  readonly majority: string;
  readonly kind: DataKind;
}

/** 進学した人の割合。年ごとの進学率がない時代は、同じ年代に生まれた人の学歴の割合（P11）。 */
function shareText({ basis, majority }: MajorityComparison): string {
  const label = basis.startsWith("その年の") ? "同じ年の進学率" : "同じ年代に生まれた人の割合";
  return `${label} ${majority.toFixed(1)}%`;
}

/** 毎年の「多数派との比較」を、一生ぶんにまとめる。 */
export function lifetimeComparisons(records: readonly YearRecord[]): LifetimeComparison[] {
  const all = records.flatMap((record) => record.log.comparisons);
  const of = (prefix: string): MajorityComparison[] =>
    all.filter((comparison) => comparison.metric.startsWith(prefix));
  const out: LifetimeComparison[] = [];

  const atFifteen = of("15歳で進学")[0];
  if (atFifteen !== undefined) {
    out.push({
      metric: "15歳で進学したか",
      protagonist: atFifteen.protagonist === 100 ? "はい" : "いいえ",
      majority: shareText(atFifteen),
      kind: atFifteen.majorityKind,
    });
  }
  const university = of("大学進学")[0];
  if (university !== undefined) {
    out.push({
      metric: "大学に進んだか",
      protagonist: university.protagonist === 100 ? "はい" : "いいえ",
      majority: shareText(university),
      kind: university.majorityKind,
    });
  }
  const pay = of("年収").filter((comparison) => comparison.majority > 0);
  if (pay.length > 0) {
    // 年によって物価が違うので、金額ではなく「平均の何%だったか」を平均する
    const ratio = pay.reduce((sum, item) => sum + item.protagonist / item.majority, 0) / pay.length;
    out.push({
      metric: `年収（働いた${String(pay.length)}年の平均）`,
      protagonist: `平均の${String(Math.round(ratio * 100))}%`,
      majority: "同じ年齢・学歴の平均 ＝ 100%",
      kind: farthest(pay.map((item) => item.majorityKind)),
    });
  }
  const jobless = of("失業");
  if (jobless.length > 0) {
    const expected = jobless.reduce((sum, item) => sum + item.majority / 100, 0);
    out.push({
      metric: "失業した年数",
      protagonist: `${String(jobless.filter((item) => item.protagonist === 100).length)}年`,
      majority: `毎年の失業率を足すと ${expected.toFixed(1)}年`,
      kind: farthest(jobless.map((item) => item.majorityKind)),
    });
  }
  return out;
}
