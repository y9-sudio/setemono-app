import type { Allocation } from "@toki/schema";

/**
 * 人生モデルの「ゲームの決まり」（設定値）。2026-12-06 承認：統計の事実ではないので出典はなく、
 * 理由を書いてここにまとめ、画面でも事実とは別に「ゲームの決まり」と表示する。
 *
 * 主人公のお金の数字（賃金・税・社会保険料・物価）は出典つきの統計と制度データから計算し、ここには置かない。
 * 能力（健康・学力・仕事の力・地域での影響力）は 0〜100 の点数。
 */

/** 設定値と、その理由（画面の「ゲームの決まり」に出す）。 */
export interface ExplainedRule {
  readonly label: string;
  readonly reason: string;
}

export const LIFE_PARAMS = {
  stages: {
    /** 高校に入る年齢 */
    highSchoolAge: 15,
    /** 進路（大学か就職か）を決める年齢 */
    decisionAge: 18,
    /** 大学の年数 */
    universityYears: 4,
    /** 引退して年金を受け取り始める年齢 */
    retirementAge: 65,
    /** 資源を配分できるようになる年齢（それまでは子どもで、配分しない） */
    allocationAge: 15,
    /** 国民年金の保険料を納める期間（この年齢から、終わりの年齢の前まで） */
    basicPensionFromAge: 20,
    basicPensionUntilAge: 60,
  },
  initial: {
    health: 80,
    study: 10,
    work: 0,
    influence: 0,
  },
  growth: {
    /**
     * 能力は毎年「努力に見合った水準（目標）」に向かって、差の一定割合だけ近づく。
     * 努力 ＝ その分類に配った時間（timeWeight）と体力（残り）の加重平均（0〜1）＋ お金の効き目。
     * 目標 ＝ 100 × 努力 ÷ fullEffort（努力が fullEffort 以上なら100点）。
     * 既定の配分で続けると、学力・仕事の力はおよそ50点（統計の平均と同じ）になるように選んだ値。
     */
    timeWeight: 0.6,
    /** お金の効き目：その分類に使った額 ÷ 大人1人分の生活費1年分（最大1）に掛ける重み */
    moneyWeight: 0.5,
    /** 6〜14歳の子どもの学力の伸び（1年あたり。子どもは配分をしない） */
    childStudyPerYear: 3,
    childStudyFromAge: 6,
    studyFullEffort: 0.8,
    /** 学生は差の30%、大人は差の10%ずつ近づく（大人は学び直しも忘れるのもゆっくり） */
    studySpeedStudent: 0.3,
    studySpeedAdult: 0.1,
    workFullEffort: 1,
    /** 仕事の努力に、学びの努力のこの割合を足す */
    workFromLearning: 0.3,
    workSpeed: 0.25,
    /** 働いていない年は、差の10%ずつ0点に近づく */
    workSpeedNotWorking: 0.1,
    /** 働き始めた年の仕事の力 ＝ 学力 × この割合（学んだことが仕事の土台になる） */
    workStartFromStudy: 0.8,
    /** 健康の目標 ＝ healthBase ＋ healthRange × 努力 ÷ healthFullEffort − 年齢による低下 − 働きすぎ */
    healthBase: 40,
    healthRange: 60,
    healthFullEffort: 0.5,
    healthSpeed: 0.3,
    /** 40歳から、1歳ごとに健康の目標が 0.8 点下がる */
    healthAgingFromAge: 40,
    healthAgingPerYear: 0.8,
    /** 仕事に体力を50%より多く、時間を60%より多く使うと、超えた分（割合）× 40 点だけ健康の目標が下がる */
    overworkStaminaThreshold: 0.5,
    overworkTimeThreshold: 0.6,
    overworkPenalty: 40,
    influenceFullEffort: 0.4,
    influenceSpeed: 0.15,
    /** 立場があると、地域での影響力の目標が上がる */
    influencePositionBonus: { resident: 0, neighborhood_officer: 10, city_councilor: 25 },
    /** 1年あたりの能力の変化の上限（点。ルール5の考え方で、急な変化を起こさない。病気などの出来事は別） */
    maxAnnualChange: 15,
    minHealth: 5,
  },
  wages: {
    /** 仕事の力が平均（50点）のとき1倍。0点で 1 - spread、100点で 1 + spread */
    skillSpread: 0.2,
    /** 失業した年に給与を受け取れる割合（半年で再就職するとみなす） */
    jobLossPayShare: 0.5,
    /** 病気で「休む」を選んだ年に給与を受け取れる割合 */
    illnessRestPayShare: 0.8,
  },
  household: {
    /** 親と同居している間に、家に入れるお金（大人1人分の生活費に対する割合） */
    withParentsCostShare: 0.4,
    /** 一人暮らしを始めるのは、この年齢以上で働いていて、住まいにお金か時間を一定以上配分したとき */
    moveOutAge: 22,
    moveOutHousingShare: 10,
    /** 子どもが世帯にいる年数（生まれた年から、この年齢になるまで） */
    childLeavesAtAge: 22,
    maxChildren: 4,
    /** 配偶者の働き方：同じ年齢の学歴計の平均年収に対する割合と、手取りにするときに引く割合 */
    spouseEarningsRatio: 0.5,
    spouseDeductionRate: 0.2,
  },
  events: {
    /** 結婚の機会が来る確率（年齢ごと、家族への努力が平均的なとき） */
    marriageBase: [
      { fromAge: 20, toAge: 24, probability: 0.04 },
      { fromAge: 25, toAge: 34, probability: 0.1 },
      { fromAge: 35, toAge: 39, probability: 0.06 },
      { fromAge: 40, toAge: 49, probability: 0.02 },
    ],
    childBase: 0.12,
    childFromAge: 22,
    childToAge: 44,
    /** 家族への努力（0〜1）が確率をどれだけ動かすか：確率 × (low + slope × 努力) */
    familyEffortLow: 0.5,
    familyEffortSlope: 1.5,
    /** 失業：その年の完全失業率 × (high - slope × 仕事の力/100) */
    jobLossSkillHigh: 1.6,
    jobLossSkillSlope: 1.2,
    illnessBase: 0.01,
    /** 健康がこの点より低いと、足りない1点ごとに確率が 1/200 上がる */
    illnessHealthThreshold: 60,
    illnessHealthDivisor: 200,
    illnessAgeFrom: 50,
    illnessAgePerYear: 0.002,
    illnessHealthLoss: 15,
    illnessTreatRecovery: 10,
    illnessRestRecovery: 5,
    /** 治療にかかるお金（大人1人分の生活費1年分に対する割合） */
    illnessTreatCostShare: 0.1,
    /** 大学に合格する確率 ＝ (学力 - offset) / range（0〜1に収める） */
    universityPassOffset: 20,
    universityPassRange: 40,
    /** 回答のないときに大学を選ぶ学力 */
    universityDefaultStudy: 45,
    neighborhoodRoleInfluence: 25,
    neighborhoodRoleProbability: 0.3,
    councilElectionInfluence: 50,
    councilElectionProbability: 0.25,
    councilWinOffset: 40,
    councilWinRange: 60,
    civicMinAge: 25,
    civicMaxAge: 74,
  },
  scenario: {
    /** 未来の標準シナリオ：直近この年数の平均の伸び（または平均の水準）が続く */
    trendYears: 10,
  },
} as const;

/** 画面の「ゲームの決まり」に出す説明。 */
export const LIFE_RULE_EXPLANATIONS: readonly ExplainedRule[] = [
  {
    label: "年齢と段階",
    reason:
      "0〜14歳は子ども（配分なし）、15〜17歳は高校、18歳で大学か就職を選び、大学なら22歳で就職、65歳で引退する。高校進学率が9割を超えた時代を基準にした簡略化。",
  },
  {
    label: "年収の形",
    reason:
      "2025年の賃金構造基本統計調査の年齢・学歴別の年収の形が全期間で同じとし、毎月勤労統計の名目賃金指数で年ごとの水準を動かす。実際の年齢別の形は時代で変わる。",
  },
  {
    label: "仕事の力と年収",
    reason: "仕事の力が50点で統計の平均と同じ年収。0点で2割少なく、100点で2割多い。",
  },
  {
    label: "配分の効き方",
    reason:
      "その分類に配った時間（6割）と体力（4割）が努力になり、能力は毎年「努力に見合った水準」に近づく。お金はその分類に使った額が生活費1年分に近いほど効く。既定の配分ではおよそ50点（統計の平均）になる。1年の変化は15点まで。",
  },
  {
    label: "生活費",
    reason:
      "家計調査の二人以上の世帯の消費支出を √世帯人員 で割って大人1人分にし、自分の世帯の √人数 をかける。親と同居している間は、その4割を家に入れる。",
  },
  {
    label: "配偶者の収入",
    reason:
      "結婚すると、配偶者が同じ年齢の学歴計の平均年収の5割を稼ぎ、その2割を税と社会保険料として引いた額を家計に入れる（性別を持たないための簡略化）。",
  },
  {
    label: "人生の節目の起きやすさ",
    reason:
      "結婚・子ども・病気・地域の役・選挙の確率はゲームの設定。失業だけはその年の完全失業率（統計）をもとに、仕事の力で上下させる。",
  },
  {
    label: "未来の標準シナリオ",
    reason:
      "2026年以降は、名目賃金指数と消費者物価指数が直近10年の平均の伸びで続き、失業率と世帯人員は直近10年の平均が続き、制度は最後の版が続くと仮定する。",
  },
  {
    label: "寿命",
    reason: "P4 では寿命を扱わない（生命表による死亡は今後の課題）。",
  },
];

/** 配分の既定（回答のない年に使う）。段階ごと。 */
export const DEFAULT_ALLOCATIONS: Readonly<
  Record<"student" | "working" | "unemployed" | "retired", Allocation>
> = {
  student: {
    time: { housing: 0, learning: 45, work: 0, family: 20, finance: 0, health: 25, community: 10 },
    money: { housing: 0, learning: 20, work: 0, family: 15, finance: 50, health: 15, community: 0 },
    stamina: {
      housing: 0,
      learning: 40,
      work: 0,
      family: 10,
      finance: 0,
      health: 40,
      community: 10,
    },
  },
  working: {
    time: { housing: 5, learning: 10, work: 50, family: 15, finance: 0, health: 15, community: 5 },
    money: {
      housing: 10,
      learning: 10,
      work: 5,
      family: 20,
      finance: 35,
      health: 15,
      community: 5,
    },
    stamina: {
      housing: 0,
      learning: 5,
      work: 50,
      family: 15,
      finance: 0,
      health: 25,
      community: 5,
    },
  },
  unemployed: {
    time: { housing: 5, learning: 30, work: 30, family: 15, finance: 0, health: 15, community: 5 },
    money: {
      housing: 0,
      learning: 20,
      work: 10,
      family: 20,
      finance: 40,
      health: 10,
      community: 0,
    },
    stamina: {
      housing: 0,
      learning: 30,
      work: 30,
      family: 15,
      finance: 0,
      health: 20,
      community: 5,
    },
  },
  retired: {
    time: { housing: 5, learning: 10, work: 0, family: 30, finance: 0, health: 30, community: 25 },
    money: { housing: 5, learning: 5, work: 0, family: 25, finance: 40, health: 20, community: 5 },
    stamina: {
      housing: 0,
      learning: 10,
      work: 0,
      family: 30,
      finance: 0,
      health: 35,
      community: 25,
    },
  },
};
