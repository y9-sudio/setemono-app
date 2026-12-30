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
    /** 国民年金の保険料の納付が始まった年（1961年4月。厚生労働省）と、その年に数える月数 */
    basicPensionStartYear: 1961,
    basicPensionStartYearMonths: 9,
  },
  schools: {
    /** 高校進学率（%）がこれに届かない年は、15歳でも進路を選ぶ（2026-12-27 承認） */
    highSchoolChoiceBelow: 90,
    /** 新制高等学校が始まった年（文部省「学制百年史」）。画面で使う学校の名前を分ける */
    newHighSchoolFrom: 1948,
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
    influencePositionBonus: {
      resident: 0,
      neighborhood_officer: 10,
      city_councilor: 25,
      mayor: 40,
    },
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
    /** 今の地方自治の仕組み（市長も選挙で選ぶ）が始まった年：地方自治法の施行（事実カード jp-1947-local-autonomy-law） */
    localAutonomyFrom: 1947,
    /**
     * 東京の特別区の区長を、選挙で選ばなかった期間（1952年の法改正で区議会が都知事の同意を得て選ぶ形になり、
     * 1975年に選挙が戻った。事実カード jp-13-1952-ward-mayor-appointed・jp-13-1975-ward-mayor-elected。P16）
     */
    wardMayorNotElected: { from: 1952, to: 1974 },
    /** 市・区・町が生まれた年（それぞれの事実カード「〜が生まれる」。P12・P13・P15・P16） */
    cityFoundedIn: {
      "JP-01100": 1922,
      "JP-01202": 1922,
      "JP-01204": 1922,
      "JP-04100": 1889,
      "JP-08201": 1889,
      "JP-09201": 1896,
      "JP-10201": 1892,
      "JP-11100": 2001,
      "JP-12100": 1921,
      "JP-13104": 1947,
      "JP-13108": 1947,
      "JP-13112": 1932,
      "JP-14100": 1889,
      "JP-14130": 1924,
      "JP-14150": 1954,
      "JP-15100": 1889,
      "JP-22100": 1889,
      "JP-22130": 1911,
      "JP-23100": 1889,
      "JP-25201": 1898,
      "JP-26100": 1889,
      "JP-26204": 1951,
      "JP-26206": 1955,
      "JP-26207": 1972,
      "JP-26208": 1972,
      "JP-26209": 1972,
      "JP-26210": 1977,
      "JP-26211": 1997,
      "JP-27100": 1889,
      "JP-27140": 1889,
      "JP-27203": 1936,
      "JP-27204": 1939,
      "JP-27205": 1940,
      "JP-27207": 1943,
      "JP-27211": 1948,
      "JP-27220": 1956,
      "JP-27224": 1966,
      "JP-27301": 1940,
      "JP-27321": 1977,
      "JP-27322": 1956,
      "JP-28100": 1889,
      "JP-28202": 1916,
      "JP-28204": 1925,
      "JP-28206": 1940,
      "JP-28207": 1940,
      "JP-28214": 1954,
      "JP-28217": 1954,
      "JP-28219": 1958,
      "JP-28301": 1955,
      "JP-29201": 1898,
      "JP-30201": 1889,
      "JP-33100": 1889,
      "JP-34100": 1889,
      "JP-40100": 1963,
      "JP-40130": 1889,
      "JP-40203": 1889,
      "JP-43100": 1889,
      "JP-43216": 2006,
      "JP-43403": 1956,
      "JP-43404": 1955,
      "JP-47201": 1921,
      "JP-47211": 1974,
    } as Readonly<Record<string, number>>,
    councilElectionInfluence: 50,
    councilElectionProbability: 0.25,
    councilWinOffset: 40,
    councilWinRange: 60,
    /** 市長選：市議会議員で影響力がこの点以上。当選の確率 ＝ (影響力 - offset) / range */
    mayorElectionInfluence: 65,
    mayorElectionProbability: 0.25,
    mayorWinOffset: 50,
    mayorWinRange: 100,
    /** 市長の任期と再選（現職は当選しやすい） */
    mayorTermYears: 4,
    mayorReelectionOffset: 40,
    mayorReelectionRange: 80,
    civicMinAge: 25,
    civicMaxAge: 74,
  },
  mortality: {
    /** 寿命の判定を始める年齢（2026-12-27 承認：若くして突然終わらないようにする） */
    fromAge: 65,
    /** 同じ年齢の健康の目安：65歳でこの点数、1歳ごとに下がる。既定の配分で暮らしたときに合わせた値 */
    typicalHealthAt65: 63,
    typicalHealthPerYear: 0.8,
    typicalHealthMin: 5,
    /** 目安よりこの点数だけ健康が高いと死亡率は半分、低いと2倍 */
    healthHalving: 20,
    minFactor: 0.5,
    maxFactor: 2,
  },
  scenario: {
    /** 未来の標準シナリオ：直近この年数の平均の伸び（または平均の水準）が続く */
    trendYears: 10,
    /** 場所ごとの値段（地価・建築単価）：直近の勢いをこの年数で弱め、その後は物価と同じ率（2026-12-27 承認） */
    priceTrendFadeYears: 20,
  },
  housing: {
    /**
     * 民間の変動金利（%）＝ その年の短期プライムレート ＋ この上乗せ。毎年見直す。
     * 銀行の変動金利型の住宅ローンの店頭金利は、短期プライムレートに1%を上乗せして決める例が多いが、
     * 出典を確かめられていないのでゲームの決まり。金利の優遇（引き下げ）は入れていない。
     */
    variableRateSpread: 1,
    /** ローンの審査：1年目の返済額 ÷ 前の年の年収（額面）がこの割合以下でないと借りられない */
    maxRepaymentRatio: 0.35,
  },
  jobs: {
    /**
     * 応募した仕事に採用される確率の土台（雇用形態・企業規模ごと）。これに、有効求人倍率と仕事の力による
     * 上乗せを足す。大企業の正社員ほど狭き門とするゲームの決まり（統計の採用率ではない）。
     */
    baseChance: {
      regular: { large: 0.3, medium: 0.5, small: 0.7 },
      non_regular: { large: 0.8, medium: 0.85, small: 0.9 },
    },
    /** （有効求人倍率 − 1）× この値を足す（求人が多い年ほど採用されやすい） */
    openingsWeight: 0.3,
    /** （仕事の力 − 50）÷ 50 × この値を足す */
    skillWeight: 0.3,
    minChance: 0.05,
    maxChance: 0.95,
  },
} as const;

/** 画面の「ゲームの決まり」に出す説明。 */
export const LIFE_RULE_EXPLANATIONS: readonly ExplainedRule[] = [
  {
    label: "年齢と段階",
    reason:
      "0〜14歳は子ども（配分なし）、15〜17歳は高校、18歳で大学か就職を選び、大学なら22歳で就職、65歳で引退する。高校進学率が9割に届かない年（1973年まで）に15歳になる人は、15歳でも高校か就職かを選び、就職すると中学卒の年収で働く。昔の学校（旧制）も、この15歳と18歳の区切りに当てはめた簡略化。",
  },
  {
    label: "始まりの年より前の人生",
    reason:
      "1959年までに生まれた人は、選び始める年を決められる。それより前の進路は、その年の高校進学率（1950年から）と、同じ年代に生まれた人の1990年の国勢調査での最終学歴の割合を確率にして、乱数で決める。結婚・子どもなどは、回答しなかったときと同じ決まりで進む。",
  },
  {
    label: "戦争の時代",
    reason:
      "主人公の徴兵・戦死・空襲の被害は、ゲームでは判定しない。実際には多くの人が戦争で亡くなり、暮らしを失った。戦争の出来事は、出典つきの事実カードで伝える。",
  },
  {
    label: "昔の街の役職",
    reason:
      "市議会議員と市長（町では町議会議員と町長、東京の区では区議会議員と区長）の選挙は、市・区・町が生まれた年と、今の地方自治の仕組みが始まった1947年の、遅いほうの年から。生まれた年はそれぞれの事実カード（例：茨木市は1948年、宝塚市は1954年、北九州市は1963年、さいたま市は2001年）。いまの市ができる前の、もとの町や村の選挙は入れていない。東京の区長は、1952〜1974年は選挙で選ばなかったので、その間は区長選挙が起きない。",
  },
  {
    label: "1972年までの沖縄",
    reason:
      "沖縄県は、1972年に日本に復帰するまでアメリカの統治のもとにあった（事実カード）。そのころの沖縄だけの制度・賃金・物価・選挙のデータはまだ入れていないので、ゲームでは日本のほかの県と同じ決まりで計算する。那覇市・沖縄市の人口は1970年から。",
  },
  {
    label: "1946年までのお金",
    reason:
      "全国の物価・賃金・家計の統計がそろうのは1947年からなので、1946年まではお金を計算せず「データなし」とする。1947年を貯金0円から始める。",
  },
  {
    label: "年収の形",
    reason:
      "2025年の賃金構造基本統計調査の年齢・学歴別の年収の形が全期間で同じとし、毎月勤労統計の名目賃金指数で年ごとの水準を動かす。1969年までは、範囲の違う毎月勤労統計の現金給与総額を1970年でつないだ推計を使う。実際の年齢別の形は時代で変わる。",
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
      "家計調査の消費支出を √世帯人員 で割って大人1人分にし、自分の世帯の √人数 をかける。1962年までは都市の世帯、1999年までは農林漁家を除く世帯の値を使う。親と同居している間は、その4割を家に入れる。",
  },
  {
    label: "配偶者の収入",
    reason:
      "結婚すると、配偶者が同じ年齢の学歴計の平均年収の5割を稼ぎ、その2割を税と社会保険料として引いた額を家計に入れる（性別を持たないための簡略化）。",
  },
  {
    label: "人生の節目の起きやすさ",
    reason:
      "結婚・子ども・病気・地域の役・選挙（市議会・市長）の確率はゲームの設定。失業だけはその年の完全失業率（統計）をもとに、仕事の力で上下させる。",
  },
  {
    label: "寿命",
    reason:
      "65歳から毎年、その年・その年齢の実際の死亡率（男女計。将来は社人研の将来生命表の死亡中位）で、人生が終わるかを判定する。健康の点数が同じ年齢の目安（65歳で63点、1歳ごとに0.8点ずつ下がる）より20点高いと死亡率は半分、20点低いと2倍（半分〜2倍の範囲）。65歳より前は判定しない。亡くなったあとも街と世界は最後の年まで続く。",
  },
  {
    label: "年金",
    reason:
      "基礎年金は、国民年金の保険料の納付が始まった1961年4月から、20〜59歳の月数で数える。満額になる月数と厚生年金の乗率は、生年月日ごとの経過措置の表を使う（誕生日は7月1日とみなす）。1925年までに生まれた人は旧い制度の年金を受け取るが、計算式の出典を入れていないので、1926年生まれの表で計算した推計とする。",
  },
  {
    label: "未来の標準シナリオ",
    reason:
      "2026年以降は、賃金・物価・失業率・金利を未来シナリオ（楽観・標準・悲観）の仮定で計算し、世帯人員などシナリオにない指標は直近10年の平均、制度は最後の版が続くと仮定する。地価と建築単価は、直近10年の平均の伸びを20年かけて弱め、その後は物価と同じ率で動かす。",
  },
  {
    label: "住宅の値段",
    reason:
      "新築の一戸建てを、土地と建物に分けて買う。土地は国土数値情報の地価公示から作った市区町村の住宅地の平均価格（円/m²）× 敷地の面積、建物は建築着工統計の都道府県の居住専用住宅の工事費予定額 ÷ 床面積（木造・木造以外）× 延べ床面積。諸費用・消費税の別計算・固定資産税は入れていない。",
  },
  {
    label: "住宅ローンの金利",
    reason:
      "公的な固定金利は、買った年の7月1日の旧住宅金融公庫の基準金利が返し終わるまで続く。民間の変動金利は、毎年7月1日の短期プライムレートに1%を上乗せした金利で、毎年見直す（上乗せの幅はゲームの決まり）。返済は元利均等・毎月払い。",
  },
  {
    label: "ローンの審査",
    reason:
      "1年目の返済額が前の年の年収（額面）の35%以下でないと借りられない（ゲームの決まり）。前の年に給与のない人は借りられない。",
  },
  {
    label: "住宅ローン控除",
    reason:
      "住み始めた年の制度（居住年別の表）で、年末の残高から控除額を計算し、所得税から引く。引ききれない額は、制度にあれば翌年の住民税から引く。所得の要件・床面積の要件も、住み始めた年の制度を使い続ける。",
  },
  {
    label: "持ち家と生活費",
    reason:
      "家を買っても、生活費（家計調査の消費支出）は変えず、ローンの返済を別に払う。家計調査の消費支出には平均的な家賃が入っているので、持ち家の人は少し多めに払う形になる（簡略化）。家は売らない。",
  },
  {
    label: "就職の応募",
    reason:
      "企業規模（1,000人以上・100〜999人・10〜99人）と雇用形態（正社員・それ以外）を選んで応募する。採用の確率は、土台（大企業の正社員30%〜小企業の正社員以外90%）＋（有効求人倍率−1）×0.3 ＋（仕事の力−50）÷50×0.3 で、5〜95%の範囲（ゲームの決まり）。",
  },
  {
    label: "業種と年収",
    reason:
      "応募のときに製造業か製造業以外を選べる。賃金構造基本統計調査（2025年）の年齢階級ごとの「その業種の年収 ÷ 全体の年収」を、企業規模・雇用形態の倍率とは独立なものとしてかける（全期間で同じとする）。採用の確率は業種で変えない。",
  },
  {
    label: "住む街・業種と失業",
    reason:
      "失業の確率のもとになる失業率 ＝ 街の倍率 ×｛全国の失業率 ＋（産業の倍率 − 1）× 海外の「もしも」が変えた失業率｝。街の倍率は国勢調査の失業率の全国に対する比（1980〜2020年。調査のあいだは直線でつなぎ、その前と後は最初と最後の値）。産業の倍率は、産業連関表（2020年）の付加価値のうち輸出が生んだ割合の、全産業の平均に対する比で、製造業は約2.7倍、製造業以外は約0.6倍。業種を決めていない人は、住む街の第2次産業の割合から計算する。",
  },
  {
    label: "企業規模・雇用形態と年収",
    reason:
      "賃金構造基本統計調査（2025年）の年齢階級ごとに「その企業規模・雇用形態の年収 ÷ 全体の年収」を、毎月の給与と賞与に分けて学歴別の年収にかける。応募していない人・失業した後は全体の平均。",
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
