import type { InfluenceTarget, TownAction } from "@toki/schema";
import type { ExplainedRule } from "../life/params";
import type { BusinessType, Position } from "../life/types";

/**
 * 街への影響（D8）の「ゲームの決まり」（設定値）。設計は region/DESIGN.md。
 * 動かせる大きさの上限だけは、周りの市の実際の差から計算したデータ（influence_limits.json）を使い、ここには置かない。
 */

/** 街に働きかけるときの立場。 */
export type Role = Position | BusinessType;

/** 働きかけの種類ごとの、効く向きと重み（1 ＝ その指標の1年の上限いっぱい）と、できる立場。 */
export interface TownActionRule {
  readonly roles: readonly Role[];
  readonly effects: Readonly<Partial<Record<InfluenceTarget, number>>>;
}

interface InfluenceParams {
  readonly rolePower: Readonly<Record<Role, number>>;
  readonly civicFullEffort: number;
  readonly publicOfficeFullEffort: number;
  readonly businessFullEffort: number;
  readonly returnRate: number;
  readonly actions: Readonly<Record<Exclude<TownAction, "none">, TownActionRule>>;
  readonly business: Readonly<
    Record<BusinessType, { readonly minWork: number; readonly costYears: number }>
  >;
}

export const INFLUENCE_PARAMS: InfluenceParams = {
  /** 立場の力（1 ＝ 市長。1年の上限いっぱいまで動かせる） */
  rolePower: {
    resident: 0.02,
    neighborhood_officer: 0.06,
    shop_owner: 0.06,
    executive: 0.2,
    city_councilor: 0.25,
    developer: 0.45,
    mayor: 1,
  },
  /** 地域の立場：地域への関わり（議員・市長は仕事も含む）の努力がこの値で全力になる */
  civicFullEffort: 0.2,
  publicOfficeFullEffort: 0.4,
  /** 商売の立場：仕事の努力がこの値で全力になる */
  businessFullEffort: 0.4,
  /** ずれは毎年この割合だけ史実（推計）に戻ろうとする */
  returnRate: 0.02,
  actions: {
    children: {
      roles: ["resident", "neighborhood_officer", "city_councilor", "mayor"],
      effects: { child_share: 1, population: 0.6, aging_rate: -0.5 },
    },
    commerce: {
      roles: [
        "neighborhood_officer",
        "shop_owner",
        "executive",
        "developer",
        "city_councilor",
        "mayor",
      ],
      effects: { retail_sales: 1, land_price: 0.3, population: 0.2 },
    },
    housing: {
      roles: ["developer", "city_councilor", "mayor"],
      effects: {
        population: 1,
        child_share: 0.4,
        aging_rate: -0.4,
        retail_sales: 0.3,
        land_price: -0.3,
      },
    },
    greenery: {
      roles: ["resident", "neighborhood_officer", "city_councilor", "mayor"],
      effects: { land_price: 1, population: -0.3 },
    },
    elderly: {
      roles: ["resident", "neighborhood_officer", "city_councilor", "mayor"],
      effects: { population: 0.3, aging_rate: 0.6, retail_sales: 0.1 },
    },
  },
  /** 商売：始める・広げるのに要る仕事の力（点）と、費用（大人1人分の生活費の何年分か） */
  business: {
    shop_owner: { minWork: 40, costYears: 3 },
    executive: { minWork: 50, costYears: 6 },
    developer: { minWork: 55, costYears: 12 },
  },
};

export const TOWN_ACTION_LABELS_JA: Readonly<
  Record<TownAction, { readonly title: string; readonly description: string }>
> = {
  none: { title: "特に働きかけない", description: "街は史実（未来は公式の推計）に近づいていく。" },
  children: {
    title: "子育てを応援する",
    description: "見守りや子ども会から、保育所づくりまで。子どものいる世帯が増える。",
  },
  commerce: {
    title: "商いを盛り上げる",
    description: "商店街の催しや出店。店の売り上げが伸び、地価も少し上がる。",
  },
  housing: {
    title: "住まいを増やす",
    description: "住宅地の開発を進める。人口は増えるが、家が増えた分だけ地価は少し下がる。",
  },
  greenery: {
    title: "景観とみどりを守る",
    description: "建物の高さや開発をおさえる。地価は上がるが、住める人は少し減る。",
  },
  elderly: {
    title: "年をとっても住める街にする",
    description: "見守りや介護の支え。高齢の人が街に残り、高齢化率は上がる。",
  },
};

/** 画面の「ゲームの決まり」に出す説明。 */
export const INFLUENCE_RULE_EXPLANATIONS: readonly ExplainedRule[] = [
  {
    label: "街を動かせる大きさの上限",
    reason:
      "近くの市どうしの伸び方の実際の差を上限にする。兵庫県の市町は阪神間の6市、大阪府の市町は北摂の7市、京都府の市は府の南部の4市で比べる。ほかの都道県は、同じ県の市（数が足りなければ、となりの県の市も合わせる）で比べ、東京の区は多摩の市で比べる。比べた市の名前は「街への影響」の欄に出る。町・東京の区・政令指定都市は人口の規模が大きく違うので比べる市には入れず、その地域の市の上限を使う。市長が全力で働きかけても、1年に動くのは市どうしの差の標準偏差まで、累計では市の平均から一番離れた市の差まで。差には地形・鉄道・国の開発なども含まれるので、「政策の効果」を測ったものではない。",
  },
  {
    label: "立場の力",
    reason:
      "市長を1として、開発業者0.45、市議会議員0.25、経営者0.2、自治会の役員と商店主0.06、住民0.02。これに、地域の立場なら影響力（点）と地域への関わりの努力、商売の立場なら仕事の力と仕事の努力をかける。働きかけは選んだ年から毎年続き、街には翌年に表れる。ずれは毎年2%ずつ史実に戻ろうとするので、やめると少しずつ小さくなる。",
  },
  {
    label: "働きかけの効く向き",
    reason:
      "子育て・商い・住まい・景観・高齢の人の5つから選ぶ。どの指標にどちら向きに効くかはゲームの設定で、良いことばかりにはならない（例：住まいを増やすと地価は下がり、景観を守ると人口は減る）。別の市に住んでいる間は、地域の立場では働きかけられない。",
  },
  {
    label: "商売の道",
    reason:
      "商店主 → 経営者 → 開発業者の順に進む。仕事の力（40・50・55点）と、貯金から出す費用（大人1人分の生活費の3・6・12年分）が要る。商売の収入は統計のデータがまだないので、統計の平均の年収のままにしている。失業の節目が来るか、勤め先に就職すると廃業し、65歳で引退すると商売もやめる。",
  },
  {
    label: "市長",
    reason:
      "市議会議員で影響力が65点以上になると、市長選に誘われることがある。当選の確率は影響力が100点でも5割（再選は7割5分）。4年ごとに選挙があり、負けるか75歳を過ぎると住民に戻る。市長や議員の給料は入れていない。",
  },
];
